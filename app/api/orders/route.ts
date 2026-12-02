import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoDB";
import { getSession } from "@/lib/auth/session";
import { OriginValidationError, validateRequestOrigin } from "@/lib/auth/origin";
import Order from "@/models/order";

const requiredCustomerFields = [
  "fullName",
  "phoneNumber",
  "address",
  "city",
  "email",
  "postalCode",
] as const;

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

export async function GET() {
  try {
    await connectDB();
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json(orders.map((order) => serializeOrder(order)));
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json({ message: "Failed to load orders" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession(request);
    if (session) {
      validateRequestOrigin(request);
    }

    const body = await request.json();
    const customer = body?.customer;
    const items = body?.items;
    const shippingMethod = body?.shippingMethod;
    const shippingPrice = Number(body?.shippingPrice);
    const paymentMethod = body?.paymentMethod;

    if (
      !customer ||
      requiredCustomerFields.some(
        (field) => typeof customer[field] !== "string" || !customer[field].trim()
      )
    ) {
      return NextResponse.json(
        { message: "All required customer fields must be provided." },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { message: "At least one cart item is required." },
        { status: 400 }
      );
    }

    if (
      typeof shippingMethod !== "string" ||
      !shippingMethod.trim() ||
      !Number.isFinite(shippingPrice) ||
      shippingPrice < 0 ||
      typeof paymentMethod !== "string" ||
      !paymentMethod.trim()
    ) {
      return NextResponse.json(
        { message: "Shipping and payment details are required." },
        { status: 400 }
      );
    }

    const orderItems = items.map((item: Record<string, unknown>) => ({
      productId: String(item.productId || ""),
      name: String(item.name || ""),
      slug: String(item.slug || ""),
      image: typeof item.image === "string" ? item.image : "",
      price: Number(item.price),
      quantity: Number(item.quantity),
      size: typeof item.size === "string" ? item.size : "",
      color: typeof item.color === "string" ? item.color : "",
    }));

    if (
      orderItems.some(
        (item) =>
          !item.productId ||
          !item.name ||
          !item.slug ||
          !Number.isFinite(item.price) ||
          item.price < 0 ||
          !Number.isInteger(item.quantity) ||
          item.quantity < 1
      )
    ) {
      return NextResponse.json(
        { message: "Cart contains an invalid item." },
        { status: 400 }
      );
    }

    const subtotal = orderItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );
    const total = subtotal + shippingPrice;

    await connectDB();

    const order = await Order.create({
      customer: {
        fullName: customer.fullName.trim(),
        phoneNumber: customer.phoneNumber.trim(),
        address: customer.address.trim(),
        city: customer.city.trim(),
        email: customer.email.trim().toLowerCase(),
        postalCode: customer.postalCode.trim(),
        orderNote:
          typeof customer.orderNote === "string" ? customer.orderNote.trim() : "",
      },
      items: orderItems,
      subtotal,
      total,
      shippingMethod: shippingMethod.trim(),
      shippingPrice,
      paymentMethod: paymentMethod.trim(),
      orderStatus: "pending",
      ...(session?.user.role === "customer" ? { userId: session.user.id } : {}),
    });

    return NextResponse.json(
      { message: "Order placed successfully", orderId: order._id },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof OriginValidationError) {
      return NextResponse.json(
        { message: "Request origin is not allowed." },
        { status: 403 }
      );
    }

    console.error("POST /api/orders error:", error);

    return NextResponse.json(
      { message: "Failed to place order" },
      { status: 500 }
    );
  }
}
