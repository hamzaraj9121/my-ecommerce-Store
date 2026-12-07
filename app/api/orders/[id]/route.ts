import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoDB";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { validateRequestOrigin } from "@/lib/auth/origin";
import Order, { ORDER_STATUSES, type OrderStatus } from "@/models/order";
import mongoose from "mongoose";
import Product from "@/models/product";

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
    const existingOrder = await Order.findById(id).select("orderStatus status").lean();

    if (!existingOrder) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    const currentStatus = existingOrder.orderStatus || existingOrder.status || "pending";
    if (currentStatus === "delivered" || currentStatus === "cancelled") {
      return NextResponse.json(
        { message: `A ${currentStatus} order cannot be changed.` },
        { status: 409 }
      );
    }

   let order = null as Record<string, unknown> | null;
const dbSession = await mongoose.startSession();

try {
  await dbSession.withTransaction(async () => {
    const updated = await Order.findOneAndUpdate(
      // update sirf tab ho jab status beech mein na badla ho
      { _id: id, orderStatus: existingOrder.orderStatus ?? null },
      { $set: { orderStatus } },
      { new: true, runValidators: true, session: dbSession }
    ).lean();

    if (updated && orderStatus === "cancelled") {
      for (const item of updated.items) {
        await Product.updateOne(
          { _id: item.productId },
          { $inc: { stock: item.quantity } },
          { session: dbSession }
        );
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

    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json({ message: "Failed to update order" }, { status: 500 });
  }
}