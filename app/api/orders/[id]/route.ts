import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoDB";
import Order, { ORDER_STATUSES, type OrderStatus } from "@/models/order";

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
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await connectDB();
    const order = await Order.findById(id).lean();

    if (!order) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(serializeOrder(order));
  } catch (error) {
    console.error("GET /api/orders/[id] error:", error);
    return NextResponse.json({ message: "Failed to load order" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const body = await request.json();
    const keys = Object.keys(body || {});

    if (keys.length !== 1 || keys[0] !== "orderStatus") {
      return NextResponse.json(
        { message: "Only orderStatus can be updated." },
        { status: 400 }
      );
    }

    const orderStatus = body.orderStatus as OrderStatus;
    if (!ORDER_STATUSES.includes(orderStatus)) {
      return NextResponse.json({ message: "Invalid order status." }, { status: 400 });
    }

    const { id } = await params;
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

    const order = await Order.findByIdAndUpdate(
      id,
      { $set: { orderStatus } },
      { new: true, runValidators: true }
    ).lean();

    return NextResponse.json(serializeOrder(order));
  } catch (error) {
    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json({ message: "Failed to update order" }, { status: 500 });
  }
}