import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoDB";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { validateRequestOrigin } from "@/lib/auth/origin";
import Order, { ORDER_STATUSES, type OrderStatus } from "@/models/order";
import mongoose from "mongoose";
import Product from "@/models/product";

class OrderChangedError extends Error {
  constructor() {
    super("Order changed");
    this.name = "OrderChangedError";
  }
}

function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === "string" &&
    (ORDER_STATUSES as readonly string[]).includes(value)
  );
}

function serializeOrder(order: Record<string, unknown>) {
  const subtotal = Number(order.subtotal) || 0;
  const shippingPrice = Number(order.shippingPrice) || 0;

  return {
    ...order,
    _id: String(order._id),
    total: Number(order.total) || subtotal + shippingPrice,
    orderStatus: order.orderStatus || order.status || "pending",
  };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
      return NextResponse.json({ message: "Invalid order ID." }, { status: 400 });
    }
    await connectDB();
    const order = await Order.findById(id).lean();

    if (!order) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(serializeOrder(order), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }

    console.error("GET /api/orders/[id] error:", error);
    return NextResponse.json({ message: "Failed to load order" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(request);
    validateRequestOrigin(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
    }

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      !("orderStatus" in body)
    ) {
      return NextResponse.json(
        { message: "Only orderStatus can be updated." },
        { status: 400 }
      );
    }

    const orderStatus = body.orderStatus;
    if (!isOrderStatus(orderStatus)) {
      return NextResponse.json({ message: "Invalid order status." }, { status: 400 });
    }

    const { id } = await params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
      return NextResponse.json({ message: "Invalid order ID." }, { status: 400 });
    }
    await connectDB();
    const existingOrder = await Order.findById(id)
      .select("orderStatus status stockRestored deliveredAt")
      .lean();

    if (!existingOrder) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    const currentStatus =
      existingOrder.orderStatus || existingOrder.status || "pending";
    if (currentStatus === "delivered" || currentStatus === "cancelled") {
      return NextResponse.json(
        { message: `A ${currentStatus} order cannot be changed.` },
        { status: 409 }
      );
    }

    let order = null as Record<string, unknown> | null;
    const deliveredAt =
      orderStatus === "delivered"
        ? existingOrder.deliveredAt ?? new Date()
        : existingOrder.deliveredAt ?? null;
    const dbSession = await mongoose.startSession();

    try {
      await dbSession.withTransaction(async () => {
        const updated = await Order.findOneAndUpdate(
          {
            _id: id,
            orderStatus: currentStatus,
            stockRestored: { $ne: true },
          },
          {
            $set: {
              orderStatus,
              deliveredAt,
              ...(orderStatus === "cancelled"
                ? { stockRestored: true }
                : {}),
            },
          },
          {
            returnDocument: "after",
            runValidators: true,
            session: dbSession,
          }
        )
          .lean()
          .exec();

        if (!updated) {
          throw new OrderChangedError();
        }

        if (orderStatus === "cancelled") {
          const quantitiesByProduct = new Map<string, number>();
          for (const item of updated.items) {
            const productId = String(item.productId);
            quantitiesByProduct.set(
              productId,
              (quantitiesByProduct.get(productId) || 0) + item.quantity
            );
          }

          for (const [productId, quantity] of quantitiesByProduct) {
            const restored = await Product.updateOne(
              { _id: productId },
              { $inc: { stock: quantity } },
              { session: dbSession }
            ).exec();
            if (restored.matchedCount !== 1) {
              throw new Error("A product could not be restored");
            }
          }
        }
        order = updated;
      });
    } finally {
      await dbSession.endSession();
    }

    if (!order) {
      return NextResponse.json(
        { message: "Order changed. Please refresh and try again." },
        { status: 409 }
      );
    }

    return NextResponse.json(serializeOrder(order), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    if (error instanceof OrderChangedError) {
      return NextResponse.json(
        { message: "Order changed. Please refresh and try again." },
        { status: 409 }
      );
    }

    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json({ message: "Failed to update order" }, { status: 500 });
  }
}