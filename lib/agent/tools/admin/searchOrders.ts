import { tool } from "ai";
import mongoose from "mongoose";
import { z } from "zod";
import connectDB from "@/lib/mongoDB";
import Order, { ORDER_STATUSES } from "@/models/order";
import { localDateSchema, resolveDateRange } from "./dateRange";

const ORDER_FIELDS =
  "_id createdAt orderStatus status items.productId items.name items.slug items.price items.quantity items.size items.color subtotal total shippingPrice shippingMethod paymentMethod";

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

interface OrderLookupItem {
  name: string;
  slug: string;
  quantity: number;
  price: number;
  size?: string;
  color?: string;
}

interface OrderLookupResult {
  _id: { toString(): string };
  createdAt: Date;
  orderStatus?: string;
  status?: string;
  items: OrderLookupItem[];
  subtotal: number;
  shippingPrice: number;
  total: number;
  shippingMethod: string;
  paymentMethod: string;
}

function serializeOrder(order: OrderLookupResult) {
  return {
    orderId: String(order._id),
    createdAt: order.createdAt,
    status: order.orderStatus || order.status || "pending",
    items: order.items.map((item) => ({
      name: item.name,
      slug: item.slug,
      quantity: item.quantity,
      unitPrice: item.price,
      size: item.size,
      color: item.color,
    })),
    subtotal: order.subtotal,
    shippingPrice: order.shippingPrice,
    total: order.total,
    shippingMethod: order.shippingMethod,
    paymentMethod: order.paymentMethod,
  };
}

function getIdMatchResult(matches: OrderLookupResult[]) {
  if (matches.length === 0) {
    return {
      found: false,
      hint: "No order was found for that ID. Ask the admin to check it.",
    };
  }

  if (matches.length === 1) {
    return {
      found: true,
      hint: "One order matched the supplied ID.",
      order: serializeOrder(matches[0]),
    };
  }

  return {
    found: true,
    hint: "Multiple orders match this short ID. List them and ask the admin which one they mean.",
    matches: matches.map((order) => ({
      id: String(order._id),
      date: order.createdAt,
      status: order.orderStatus || order.status || "pending",
      total: order.total,
    })),
  };
}

export const searchOrders = tool({
  description:
    "Read-only order lookup by full ID, short ID suffix, status, or date range. Returns no customer contact details or addresses.",
  inputSchema: z
    .object({
      orderId: z.string().trim().min(3).max(40).optional(),
      status: z.enum(ORDER_STATUSES).optional(),
      startDate: localDateSchema.optional(),
      endDate: localDateSchema.optional(),
      limit: z.number().int().min(1).max(25).default(10),
    })
    .refine(
      ({ orderId, status, startDate, endDate }) =>
        Boolean(orderId || status || (startDate && endDate)),
      { message: "Provide an order ID, a status, or both dates for a date-range search." }
    )
    .refine(({ startDate, endDate }) => Boolean(startDate) === Boolean(endDate), {
      message: "Provide both startDate and endDate for a date-range search.",
    }),
  execute: async ({ orderId, status, startDate, endDate, limit }) => {
    await connectDB();

    const filter: Record<string, unknown> = {};
    if (orderId) filter._id = orderId;
    if (status) filter.orderStatus = status;
    if (startDate && endDate) {
      const range = resolveDateRange(startDate, endDate);
      filter.createdAt = { $gte: range.start, $lt: range.endExclusive };
    }

    if (orderId) {
      const normalizedId = orderId.trim().replace(/^#/, "").replace(/\s+/g, "");
      const normalizedHexId = /^[0-9a-f]+$/i.test(normalizedId)
        ? normalizedId.toLowerCase()
        : "";

      if (/^[0-9a-f]{24}$/.test(normalizedHexId) && mongoose.isValidObjectId(normalizedHexId)) {
        const order: OrderLookupResult | null = await Order.findOne({
          ...filter,
          _id: normalizedHexId,
        })
          .select(ORDER_FIELDS)
          .maxTimeMS(10_000)
          .lean();
        return getIdMatchResult(order ? [order] : []);
      }

      if (/^[0-9a-f]{4,23}$/.test(normalizedHexId)) {
        const matches = await Order.aggregate<OrderLookupResult>(
          [
            {
              $match: {
                ...filter,
                $expr: {
                  $regexMatch: {
                    input: { $toString: "$_id" },
                    regex: `${escapeRegex(normalizedHexId)}$`,
                  },
                },
              },
            },
            { $sort: { createdAt: -1 } },
            { $limit: 5 },
            {
              $project: {
                _id: 1,
                createdAt: 1,
                orderStatus: 1,
                status: 1,
                "items.productId": 1,
                "items.name": 1,
                "items.slug": 1,
                "items.price": 1,
                "items.quantity": 1,
                "items.size": 1,
                "items.color": 1,
                subtotal: 1,
                total: 1,
                shippingPrice: 1,
                shippingMethod: 1,
                paymentMethod: 1,
              },
            },
          ],
          { maxTimeMS: 10_000 }
        ).exec();
        return getIdMatchResult(matches);
      }

      return getIdMatchResult([]);
    }

    const orders: OrderLookupResult[] = await Order.find(filter)
      .select(ORDER_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .maxTimeMS(10_000)
      .lean();

    return {
      found: orders.length > 0,
      count: orders.length,
      hint: orders.length ? "Orders matched the supplied filters." : "No orders matched those filters.",
      rules:
        "Rules: supplied filters are combined; dates filter createdAt using inclusive Asia/Karachi calendar days; newest orders first; customer contact and address fields are omitted.",
      orders: orders.map(serializeOrder),
    };
  },
});
