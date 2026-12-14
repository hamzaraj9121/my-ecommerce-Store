import { tool } from "ai";
import connectDB from "@/lib/mongoDB";
import Order from "@/models/order";
import { reportPeriodSchema, resolveReportPeriod } from "./dateRange";

interface SalesSummaryRow {
  salesOrderCount: number;
  merchandiseRevenue: number;
  shippingRevenue: number;
  pendingOrderCount: number;
  pendingMerchandiseValue: number;
  pendingShippingValue: number;
  cancelledOrderCount: number;
  returnedRefundedOrderCount: number;
}

const excludedStatuses = ["cancelled", "returned", "refunded"];

export const salesSummary = tool({
  description:
    "Read-only sales totals for today, yesterday, this Monday-starting week, this month, or a custom date range up to 366 days. Custom dates use YYYY-MM-DD in Asia/Karachi.",
  inputSchema: reportPeriodSchema,
  execute: async (input) => {
    await connectDB();
    const range = resolveReportPeriod(input);
    const reportableSale = {
      $and: [
        { $not: [{ $in: ["$reportStatus", excludedStatuses] }] },
        { $ne: ["$reportStatus", "pending"] },
      ],
    };
    const pending = { $eq: ["$reportStatus", "pending"] };

    const [summary] = await Order.aggregate<SalesSummaryRow>(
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
            merchandiseValue: {
              $sum: {
                $map: {
                  input: { $ifNull: ["$items", []] },
                  as: "item",
                  in: {
                    $multiply: [
                      { $ifNull: ["$$item.price", 0] },
                      { $ifNull: ["$$item.quantity", 0] },
                    ],
                  },
                },
              },
            },
          },
        },
        {
          $group: {
            _id: null,
            salesOrderCount: { $sum: { $cond: [reportableSale, 1, 0] } },
            merchandiseRevenue: {
              $sum: { $cond: [reportableSale, "$merchandiseValue", 0] },
            },
            shippingRevenue: {
              $sum: { $cond: [reportableSale, { $ifNull: ["$shippingPrice", 0] }, 0] },
            },
            pendingOrderCount: { $sum: { $cond: [pending, 1, 0] } },
            pendingMerchandiseValue: {
              $sum: { $cond: [pending, "$merchandiseValue", 0] },
            },
            pendingShippingValue: {
              $sum: { $cond: [pending, { $ifNull: ["$shippingPrice", 0] }, 0] },
            },
            cancelledOrderCount: {
              $sum: { $cond: [{ $eq: ["$reportStatus", "cancelled"] }, 1, 0] },
            },
            returnedRefundedOrderCount: {
              $sum: {
                $cond: [{ $in: ["$reportStatus", ["returned", "refunded"]] }, 1, 0],
              },
            },
          },
        },
      ],
      { maxTimeMS: 10_000 }
    ).exec();

    const totals = summary ?? {
      salesOrderCount: 0,
      merchandiseRevenue: 0,
      shippingRevenue: 0,
      pendingOrderCount: 0,
      pendingMerchandiseValue: 0,
      pendingShippingValue: 0,
      cancelledOrderCount: 0,
      returnedRefundedOrderCount: 0,
    };

    return {
      period: { startDate: range.startDate, endDate: range.endDate, timezone: "Asia/Karachi" },
      salesOrderCount: totals.salesOrderCount,
      merchandiseRevenuePKR: totals.merchandiseRevenue,
      shippingRevenuePKR: totals.shippingRevenue,
      pending: {
        orderCount: totals.pendingOrderCount,
        merchandiseValuePKR: totals.pendingMerchandiseValue,
        shippingValuePKR: totals.pendingShippingValue,
      },
      excluded: {
        cancelledOrderCount: totals.cancelledOrderCount,
        returnedRefundedOrderCount: totals.returnedRefundedOrderCount,
      },
      rules:
        "Rules: createdAt dates in Asia/Karachi (Monday-starting weeks); cancelled, returned, and refunded orders are excluded; pending orders are listed separately; merchandise uses order-item price × quantity and shipping is separate.",
    };
  },
});
