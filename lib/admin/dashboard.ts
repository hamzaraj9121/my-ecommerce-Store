import { connectDB } from "@/lib/mongoDB";
import Order, { ORDER_STATUSES, type OrderStatus } from "@/models/order";
import Product from "@/models/product";
import ReturnRequest from "@/models/returnRequest";
import User from "@/models/user";

const PAKISTAN_OFFSET_MS = 5 * 60 * 60 * 1000;
const LOW_STOCK_THRESHOLD = 5;

interface OrderStatusCount {
  _id: string;
  count: number;
}

interface TotalValue {
  _id: null;
  total: number;
}

interface MonthlyUnitCount {
  _id: string;
  units: number;
}

export interface AdminDashboardData {
  metrics: {
    totalSales: number;
    totalOrders: number;
    openReturns: number;
    customers: number;
  };
  orderStatuses: Array<{ status: OrderStatus; count: number }>;
  monthlyUnits: Array<{ month: string; label: string; units: number }>;
  recentOrders: Array<{
    id: string;
    createdAt: string | null;
    customer: string;
    email: string;
    total: number;
    paymentMethod: string;
    status: OrderStatus;
  }>;
  lowStockProducts: Array<{
    id: string;
    name: string;
    stock: number;
  }>;
}

function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

function getDeliveredOrderMatch() {
  return {
    $or: [
      { orderStatus: "delivered" },
      { orderStatus: { $exists: false }, status: "delivered" },
    ],
  };
}

function getPakistanMonthRange(now: Date) {
  const pakistanNow = new Date(now.getTime() + PAKISTAN_OFFSET_MS);
  const year = pakistanNow.getUTCFullYear();
  const month = pakistanNow.getUTCMonth();
  const firstMonth = new Date(Date.UTC(year, month - 5, 1));
  const start = new Date(firstMonth.getTime() - PAKISTAN_OFFSET_MS);
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 5 + index, 1));
    return {
      month: `${date.getUTCFullYear()}-${String(
        date.getUTCMonth() + 1
      ).padStart(2, "0")}`,
      label: new Intl.DateTimeFormat("en-PK", {
        month: "short",
        timeZone: "UTC",
      }).format(date),
      units: 0,
    };
  });

  return { start, months };
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  await connectDB();

  const { start, months } = getPakistanMonthRange(new Date());
  const [
    deliveredTotals,
    refundTotals,
    statusCounts,
    monthlyUnitCounts,
    totalOrders,
    openReturns,
    customers,
    recentOrders,
    lowStockProducts,
  ] = await Promise.all([
    Order.aggregate<TotalValue>([
      { $match: getDeliveredOrderMatch() },
      {
        $group: {
          _id: null,
          total: {
            $sum: {
              $ifNull: [
                "$total",
                {
                  $add: [
                    { $ifNull: ["$subtotal", 0] },
                    { $ifNull: ["$shippingPrice", 0] },
                  ],
                },
              ],
            },
          },
        },
      },
    ]).exec(),
    ReturnRequest.aggregate<TotalValue>([
      { $match: { status: "completed", outcome: "refunded" } },
      {
        $lookup: {
          from: Order.collection.name,
          localField: "orderId",
          foreignField: "_id",
          as: "order",
        },
      },
      { $unwind: "$order" },
      {
        $project: {
          refundTotal: {
            $sum: {
              $map: {
                input: { $ifNull: ["$items", []] },
                as: "returnItem",
                in: {
                  $let: {
                    vars: {
                      orderedItem: {
                        $arrayElemAt: [
                          {
                            $filter: {
                              input: { $ifNull: ["$order.items", []] },
                              as: "orderedItem",
                              cond: {
                                $and: [
                                  {
                                    $eq: [
                                      {
                                        $toString:
                                          "$$orderedItem.productId",
                                      },
                                      "$$returnItem.productId",
                                    ],
                                  },
                                  {
                                    $eq: [
                                      {
                                        $ifNull: [
                                          "$$orderedItem.size",
                                          "",
                                        ],
                                      },
                                      {
                                        $ifNull: [
                                          "$$returnItem.size",
                                          "",
                                        ],
                                      },
                                    ],
                                  },
                                  {
                                    $eq: [
                                      {
                                        $ifNull: [
                                          "$$orderedItem.color",
                                          "",
                                        ],
                                      },
                                      {
                                        $ifNull: [
                                          "$$returnItem.color",
                                          "",
                                        ],
                                      },
                                    ],
                                  },
                                ],
                              },
                            },
                          },
                          0,
                        ],
                      },
                    },
                    in: {
                      $multiply: [
                        { $ifNull: ["$$returnItem.quantity", 0] },
                        { $ifNull: ["$$orderedItem.price", 0] },
                      ],
                    },
                  },
                },
              },
            },
          },
        },
      },
      { $group: { _id: null, total: { $sum: "$refundTotal" } } },
    ]).exec(),
    Order.aggregate<OrderStatusCount>([
      {
        $group: {
          _id: {
            $ifNull: ["$orderStatus", { $ifNull: ["$status", "pending"] }],
          },
          count: { $sum: 1 },
        },
      },
    ]).exec(),
    Order.aggregate<MonthlyUnitCount>([
      { $match: getDeliveredOrderMatch() },
      {
        $addFields: {
          reportingDate: { $ifNull: ["$deliveredAt", "$createdAt"] },
        },
      },
      { $match: { reportingDate: { $gte: start } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: {
            $dateToString: {
              date: "$reportingDate",
              format: "%Y-%m",
              timezone: "Asia/Karachi",
            },
          },
          units: { $sum: "$items.quantity" },
        },
      },
    ]).exec(),
    Order.countDocuments().exec(),
    ReturnRequest.countDocuments({
      status: { $in: ["pending", "approved", "received"] },
    }).exec(),
    User.countDocuments({ role: "customer" }).exec(),
    Order.find()
      .select("_id createdAt customer.fullName customer.email total subtotal shippingPrice paymentMethod orderStatus status")
      .sort({ createdAt: -1, _id: -1 })
      .limit(6)
      .lean()
      .exec(),
    Product.find({ stock: { $lte: LOW_STOCK_THRESHOLD } })
      .select("_id name stock")
      .sort({ stock: 1, name: 1 })
      .limit(6)
      .lean()
      .exec(),
  ]);

  const refunded = refundTotals[0]?.total ?? 0;
  const grossSales = deliveredTotals[0]?.total ?? 0;
  const ordersByStatus = new Map(
    statusCounts.map(({ _id, count }) => [_id, count])
  );
  const unitsByMonth = new Map(
    monthlyUnitCounts.map(({ _id, units }) => [_id, units])
  );

  return {
    metrics: {
      totalSales: Math.max(0, grossSales - refunded),
      totalOrders,
      openReturns,
      customers,
    },
    orderStatuses: ORDER_STATUSES.map((status) => ({
      status,
      count: ordersByStatus.get(status) ?? 0,
    })),
    monthlyUnits: months.map((month) => ({
      ...month,
      units: unitsByMonth.get(month.month) ?? 0,
    })),
    recentOrders: recentOrders.map((order) => {
      const status = order.orderStatus || order.status || "pending";
      const subtotal = Number(order.subtotal) || 0;
      const shippingPrice = Number(order.shippingPrice) || 0;
      return {
        id: String(order._id),
        createdAt: order.createdAt?.toISOString() ?? null,
        customer: order.customer?.fullName ?? "Unknown customer",
        email: order.customer?.email ?? "",
        total: Number(order.total) || subtotal + shippingPrice,
        paymentMethod: order.paymentMethod || "—",
        status: isOrderStatus(status) ? status : "pending",
      };
    }),
    lowStockProducts: lowStockProducts.map((product) => ({
      id: String(product._id),
      name: product.name,
      stock: product.stock,
    })),
  };
}
