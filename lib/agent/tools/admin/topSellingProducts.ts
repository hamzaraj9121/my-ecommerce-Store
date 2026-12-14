import { tool } from "ai";
import connectDB from "@/lib/mongoDB";
import Order from "@/models/order";
import { reportPeriodSchema, resolveReportPeriod } from "./dateRange";

interface TopSellingProductRow {
  productKey: string;
  slug: string;
  name: string;
  quantitySold: number;
  merchandiseRevenue: number;
}

interface TopSellingReportRow {
  products: TopSellingProductRow[];
  pendingOrderCount: number;
  cancelledOrderCount: number;
  returnedRefundedOrderCount: number;
}

export const topSellingProducts = tool({
  description:
    "Read-only top-selling products for today, yesterday, this Monday-starting week, this month, or a custom date range up to 366 days. Custom dates use YYYY-MM-DD in Asia/Karachi.",
  inputSchema: reportPeriodSchema,
  execute: async (input) => {
    await connectDB();
    const range = resolveReportPeriod(input);
    const [report] = await Order.aggregate<TopSellingReportRow>(
      [
        {
          $match: {
            createdAt: { $gte: range.start, $lt: range.endExclusive },
          },
        },
        {
          $addFields: {
            reportStatus: {
              $toLower: {
                $ifNull: ["$orderStatus", { $ifNull: ["$status", "pending"] }],
              },
            },
          },
        },
        {
          $facet: {
            products: [
              {
                $match: {
                  reportStatus: { $nin: ["pending", "cancelled", "returned", "refunded"] },
                },
              },
              { $unwind: "$items" },
              {
                $addFields: {
                  productKey: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ["$items.productId", null] },
                          { $ne: ["$items.productId", ""] },
                        ],
                      },
                      "$items.productId",
                      "$items.slug",
                    ],
                  },
                },
              },
              {
                $group: {
                  _id: "$productKey",
                  slug: { $first: "$items.slug" },
                  name: { $first: "$items.name" },
                  quantitySold: { $sum: "$items.quantity" },
                  merchandiseRevenue: {
                    $sum: { $multiply: ["$items.price", "$items.quantity"] },
                  },
                },
              },
              { $sort: { quantitySold: -1, merchandiseRevenue: -1, _id: 1 } },
              { $limit: 10 },
              {
                $project: {
                  _id: 0,
                  productKey: "$_id",
                  slug: 1,
                  name: 1,
                  quantitySold: 1,
                  merchandiseRevenue: 1,
                },
              },
            ],
            statusSummary: [
              {
                $group: {
                  _id: null,
                  pendingOrderCount: {
                    $sum: { $cond: [{ $eq: ["$reportStatus", "pending"] }, 1, 0] },
                  },
                  cancelledOrderCount: {
                    $sum: { $cond: [{ $eq: ["$reportStatus", "cancelled"] }, 1, 0] },
                  },
                  returnedRefundedOrderCount: {
                    $sum: {
                      $cond: [
                        { $in: ["$reportStatus", ["returned", "refunded"]] },
                        1,
                        0,
                      ],
                    },
                  },
                },
              },
            ],
          },
        },
        {
          $project: {
            _id: 0,
            products: 1,
            pendingOrderCount: {
              $ifNull: [{ $arrayElemAt: ["$statusSummary.pendingOrderCount", 0] }, 0],
            },
            cancelledOrderCount: {
              $ifNull: [{ $arrayElemAt: ["$statusSummary.cancelledOrderCount", 0] }, 0],
            },
            returnedRefundedOrderCount: {
              $ifNull: [
                { $arrayElemAt: ["$statusSummary.returnedRefundedOrderCount", 0] },
                0,
              ],
            },
          },
        },
      ],
      { maxTimeMS: 10_000 }
    ).exec();
    const reportData = report ?? {
      products: [],
      pendingOrderCount: 0,
      cancelledOrderCount: 0,
      returnedRefundedOrderCount: 0,
    };

    return {
      period: { startDate: range.startDate, endDate: range.endDate, timezone: "Asia/Karachi" },
      pendingOrderCount: reportData.pendingOrderCount,
      excluded: {
        cancelledOrderCount: reportData.cancelledOrderCount,
        returnedRefundedOrderCount: reportData.returnedRefundedOrderCount,
      },
      products: reportData.products.map(({ merchandiseRevenue, ...product }) => ({
        ...product,
        merchandiseRevenuePKR: merchandiseRevenue,
      })),
      rules:
        "Rules: createdAt dates in Asia/Karachi (Monday-starting weeks); pending orders are counted separately; cancelled, returned, and refunded orders are excluded; grouped by order-item product ID with slug fallback; ranked by quantity, revenue tie-break.",
    };
  },
});
