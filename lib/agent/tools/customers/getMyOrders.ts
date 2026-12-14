import { tool } from "ai";
import { z } from "zod";
import connectDB from "@/lib/mongoDB";
import { getSession } from "@/lib/auth/session";
import Order from "@/models/order";

interface OrderItemResult {
  name: string;
  slug: string;
  price: number;
  quantity: number;
  size?: string;
  color?: string;
}

export function createGetMyOrdersTool(request: Request) {
  return tool({
    description:
      "Get the logged-in customer's recent CLOTHIX orders. Never ask for or accept a customer id.",
    inputSchema: z.object({
      limit: z.number().int().min(1).max(10).default(5),
    }),
    execute: async ({ limit }) => {
      const session = await getSession(request);
      if (!session || session.user.role !== "customer") {
        return {
          authenticated: false,
          message: "Sign in to view your CLOTHIX orders.",
          orders: [],
        };
      }

      await connectDB();
      const orders = await Order.find({ userId: session.user.id })
        .select("createdAt orderStatus items subtotal total shippingMethod shippingPrice paymentMethod")
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit)
        .lean();

      return {
        authenticated: true,
        found: orders.length,
        orders: orders.map((order) => ({
          id: String(order._id),
          createdAt: order.createdAt,
          orderStatus: order.orderStatus,
          items: order.items.map((item: OrderItemResult) => ({
            name: item.name,
            slug: item.slug,
            url: `/products/${item.slug}`,
            price: item.price,
            quantity: item.quantity,
            size: item.size,
            color: item.color,
          })),
          subtotal: order.subtotal,
          total: order.total,
          shippingMethod: order.shippingMethod,
          shippingPrice: order.shippingPrice,
          paymentMethod: order.paymentMethod,
        })),
      };
    },
  });
}
