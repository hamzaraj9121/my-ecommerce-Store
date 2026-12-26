import mongoose from "mongoose";
import { connectDB } from "@/lib/mongoDB";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { validateRequestOrigin } from "@/lib/auth/origin";
import Order from "@/models/order";
import Product from "@/models/product";
import ReturnRequest from "@/models/returnRequest";
import {
  validateAdminReturnAction,
  type AdminReturnRequestAction,
} from "@/lib/returnRequests/adminValidation";
import {
  adminJson,
  serializeAdminReturnRequest,
  type AdminReturnRequestRecord,
} from "../_utils";

class ReturnRequestChangedError extends Error {
  constructor() {
    super("Return request changed");
    this.name = "ReturnRequestChangedError";
  }
}

class StockUnavailableError extends Error {
  constructor() {
    super("Exchange stock is unavailable");
    this.name = "StockUnavailableError";
  }
}

interface RequestItem {
  productId: string;
  size: string;
  color: string;
  quantity: number;
  reason: string;
  resellable?: boolean | null;
}

interface ProductRecord {
  _id: { toString(): string } | string;
  stock: number;
  sizes?: string[];
  colors?: string[];
}

interface OrderRecord {
  _id: { toString(): string } | string;
  customer: {
    fullName: string;
    phoneNumber: string;
    email: string;
    address: string;
    city: string;
    postalCode: string;
    orderNote?: string;
  };
  items: Array<{
    productId: string;
    name: string;
    slug: string;
    image?: string;
    price: number;
    quantity: number;
    size?: string;
    color?: string;
  }>;
  createdAt?: Date | string;
  orderStatus?: string;
  deliveredAt?: Date | string | null;
  subtotal: number;
  shippingPrice: number;
  total: number;
  paymentMethod: string;
  shippingMethod: string;
}

function getItemKey(item: {
  productId: string;
  size?: string;
  color?: string;
}) {
  return `${item.productId}|${item.size ?? ""}|${item.color ?? ""}`;
}

function aggregateQuantities(items: RequestItem[]) {
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(
      item.productId,
      (quantities.get(item.productId) ?? 0) + item.quantity
    );
  }
  return quantities;
}

function validateResellableItems(
  requestItems: RequestItem[],
  decisions: AdminReturnRequestAction["resellableItems"]
): string | null {
  const requestKeys = new Set(requestItems.map(getItemKey));
  const decisionKeys = new Set(decisions.map(getItemKey));
  if (
    requestKeys.size !== decisionKeys.size ||
    [...requestKeys].some((key) => !decisionKeys.has(key))
  ) {
    return "Resellable decisions must include every requested item.";
  }
  return null;
}

function getStatusHistoryEntry(
  status: "pending" | "approved" | "rejected" | "completed",
  note: string
) {
  return {
    status,
    createdAt: new Date(),
    note,
  };
}

function serializeOrder(order: OrderRecord) {
  return {
    id: String(order._id),
    customer: order.customer,
    items: order.items,
    createdAt: order.createdAt ?? null,
    orderStatus: order.orderStatus ?? "pending",
    deliveredAt: order.deliveredAt ?? null,
    subtotal: order.subtotal,
    shippingPrice: order.shippingPrice,
    total: order.total,
    paymentMethod: order.paymentMethod,
    shippingMethod: order.shippingMethod,
  };
}

async function approveRequest(
  id: string,
  requestRecord: AdminReturnRequestRecord,
  data: AdminReturnRequestAction
) {
  const dbSession = await mongoose.startSession();
  let updatedRequest: AdminReturnRequestRecord | null = null;

  try {
    await dbSession.withTransaction(async () => {
      if (requestRecord.type === "exchange") {
        const quantities = aggregateQuantities(requestRecord.items);
        const products = await Product.find({
          _id: { $in: [...quantities.keys()] },
        })
          .select("_id stock sizes colors")
          .lean()
          .session(dbSession)
          .exec();
        const productsById = new Map(
          products.map((product) =>
            [String(product._id), product as ProductRecord]
          )
        );

        for (const [productId, quantity] of quantities) {
          const product = productsById.get(productId);
          const requestedSize = requestRecord.requestedSize ?? "";
          const requestedColor = requestRecord.requestedColor ?? "";
          const sizeUnavailable =
            requestedSize &&
            (product?.sizes?.length ?? 0) > 0 &&
            !product?.sizes?.includes(requestedSize);
          const colorUnavailable =
            requestedColor &&
            (product?.colors?.length ?? 0) > 0 &&
            !product?.colors?.includes(requestedColor);
          if (
            !product ||
            product.stock < quantity ||
            sizeUnavailable ||
            colorUnavailable
          ) {
            throw new StockUnavailableError();
          }
        }

        for (const [productId, quantity] of quantities) {
          const updated = await Product.findOneAndUpdate(
            { _id: productId, stock: { $gte: quantity } },
            { $inc: { stock: -quantity } },
            { session: dbSession, returnDocument: "after" }
          )
            .select("_id")
            .lean()
            .exec();
          if (!updated) {
            throw new StockUnavailableError();
          }
        }
      }

      const note = data.note || "Exchange request approved";
      const updated = await ReturnRequest.findOneAndUpdate(
        {
          _id: id,
          status: "pending",
          exchangeStockReserved: false,
        },
        {
          $set: {
            status: "approved",
            approvedAt: new Date(),
            adminNote: note,
            exchangeStockReserved: requestRecord.type === "exchange",
          },
          $push: {
            statusHistory: getStatusHistoryEntry("approved", note),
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
        throw new ReturnRequestChangedError();
      }
      updatedRequest = updated as unknown as AdminReturnRequestRecord;
    });
  } finally {
    await dbSession.endSession();
  }

  if (!updatedRequest) {
    throw new ReturnRequestChangedError();
  }
  return updatedRequest;
}

async function rejectRequest(
  id: string,
  requestRecord: AdminReturnRequestRecord,
  data: AdminReturnRequestAction
) {
  const dbSession = await mongoose.startSession();
  let updatedRequest: AdminReturnRequestRecord | null = null;

  try {
    await dbSession.withTransaction(async () => {
      if (
        requestRecord.status === "approved" &&
        requestRecord.type === "exchange" &&
        requestRecord.exchangeStockReserved &&
        !requestRecord.exchangeStockReleased
      ) {
        const quantities = aggregateQuantities(requestRecord.items);
        for (const [productId, quantity] of quantities) {
          const updated = await Product.findOneAndUpdate(
            { _id: productId },
            { $inc: { stock: quantity } },
            { session: dbSession, returnDocument: "after" }
          )
            .select("_id")
            .lean()
            .exec();
          if (!updated) {
            throw new Error("Exchange stock could not be released.");
          }
        }
      }

      const filter: Record<string, unknown> = {
        _id: id,
        status: requestRecord.status,
      };
      if (requestRecord.status === "approved") {
        filter.exchangeStockReleased = { $ne: true };
      }

      const updated = await ReturnRequest.findOneAndUpdate(
        filter,
        {
          $set: {
            status: "rejected",
            rejectedAt: new Date(),
            adminNote: data.note,
            ...(requestRecord.status === "approved" &&
            requestRecord.type === "exchange" &&
            requestRecord.exchangeStockReserved
              ? { exchangeStockReleased: true }
              : {}),
          },
          $push: {
            statusHistory: getStatusHistoryEntry("rejected", data.note),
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
        throw new ReturnRequestChangedError();
      }
      updatedRequest = updated as unknown as AdminReturnRequestRecord;
    });
  } finally {
    await dbSession.endSession();
  }

  if (!updatedRequest) {
    throw new ReturnRequestChangedError();
  }
  return updatedRequest;
}

async function receiveRequest(
  id: string,
  requestRecord: AdminReturnRequestRecord,
  data: AdminReturnRequestAction
) {
  const decisionError = validateResellableItems(
    requestRecord.items,
    data.resellableItems
  );
  if (decisionError) {
    throw new TypeError(decisionError);
  }

  const decisionByKey = new Map(
    data.resellableItems.map((decision) => [
      getItemKey(decision),
      decision.resellable,
    ])
  );
  const items = requestRecord.items.map((item) => ({
    ...item,
    resellable: decisionByKey.get(getItemKey(item)) ?? false,
  }));
  const restockQuantities = new Map<string, number>();
  for (const item of items) {
    if (item.resellable) {
      restockQuantities.set(
        item.productId,
        (restockQuantities.get(item.productId) ?? 0) + item.quantity
      );
    }
  }

  const dbSession = await mongoose.startSession();
  let updatedRequest: AdminReturnRequestRecord | null = null;
  try {
    await dbSession.withTransaction(async () => {
      const updated = await ReturnRequest.findOneAndUpdate(
        {
          _id: id,
          status: "approved",
          receivedAt: null,
          restockApplied: false,
        },
        {
          $set: {
            items,
            receivedAt: new Date(),
            restockApplied: true,
            adminNote: data.note || "Items received",
          },
          $push: {
            statusHistory: getStatusHistoryEntry(
              "approved",
              data.note || "Items received"
            ),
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
        throw new ReturnRequestChangedError();
      }

      for (const [productId, quantity] of restockQuantities) {
        const restocked = await Product.updateOne(
          { _id: productId },
          { $inc: { stock: quantity } },
          { session: dbSession }
        ).exec();
        if (restocked.matchedCount !== 1) {
          throw new Error("A returned item could not be restocked.");
        }
      }
      updatedRequest = updated as unknown as AdminReturnRequestRecord;
    });
  } finally {
    await dbSession.endSession();
  }

  if (!updatedRequest) {
    throw new ReturnRequestChangedError();
  }
  return updatedRequest;
}

async function completeRequest(
  id: string,
  requestRecord: AdminReturnRequestRecord,
  data: AdminReturnRequestAction
) {
  const expectedOutcome =
    requestRecord.type === "return" ? "refunded" : "exchanged";
  if (data.outcome !== expectedOutcome) {
    throw new TypeError(
      `A ${requestRecord.type} request must be marked ${expectedOutcome}.`
    );
  }

  const dbSession = await mongoose.startSession();
  let updatedRequest: AdminReturnRequestRecord | null = null;
  try {
    await dbSession.withTransaction(async () => {
      const updated = await ReturnRequest.findOneAndUpdate(
        {
          _id: id,
          status: "approved",
          receivedAt: { $ne: null },
          restockApplied: true,
        },
        {
          $set: {
            status: "completed",
            completedAt: new Date(),
            outcome: data.outcome,
            adminNote: data.note || `${expectedOutcome} recorded`,
          },
          $push: {
            statusHistory: getStatusHistoryEntry(
              "completed",
              data.note || `${expectedOutcome} recorded`
            ),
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
        throw new ReturnRequestChangedError();
      }
      updatedRequest = updated as unknown as AdminReturnRequestRecord;
    });
  } finally {
    await dbSession.endSession();
  }

  if (!updatedRequest) {
    throw new ReturnRequestChangedError();
  }
  return updatedRequest;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
      return adminJson({ message: "Invalid return request ID." }, 400);
    }

    await connectDB();
    const returnRequest = await ReturnRequest.findById(id).lean().exec();
    if (!returnRequest) {
      return adminJson({ message: "Return request not found." }, 404);
    }

    const order = await Order.findById(returnRequest.orderId)
      .lean()
      .exec();
    if (!order) {
      return adminJson({ message: "Order not found." }, 404);
    }

    return adminJson({
      request: serializeAdminReturnRequest(
        returnRequest as unknown as AdminReturnRequestRecord
      ),
      order: serializeOrder(order as unknown as OrderRecord),
    });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    console.error("GET /api/admin/return-requests/[id] error:", error);
    return adminJson(
      { message: "Failed to load return request." },
      500
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(request);
    validateRequestOrigin(request);
    const { id } = await params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
      return adminJson({ message: "Invalid return request ID." }, 400);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return adminJson({ message: "Invalid request body." }, 400);
    }

    const validation = validateAdminReturnAction(body);
    if (!validation.data || validation.message) {
      return adminJson(
        { message: validation.message || "Invalid status update." },
        400
      );
    }

    await connectDB();
    const requestRecord = await ReturnRequest.findById(id).lean().exec();
    if (!requestRecord) {
      return adminJson({ message: "Return request not found." }, 404);
    }
    const record = requestRecord as unknown as AdminReturnRequestRecord;
    const data = validation.data;

    if (
      data.action === "approve" &&
      record.status !== "pending"
    ) {
      return adminJson(
        { message: "Only pending requests can be approved." },
        409
      );
    }
    if (
      data.action === "reject" &&
      record.status !== "pending" &&
      record.status !== "approved"
    ) {
      return adminJson(
        { message: "This request cannot be rejected." },
        409
      );
    }
    if (
      data.action === "receive" &&
      (record.status !== "approved" ||
        Boolean(record.receivedAt) ||
        record.restockApplied)
    ) {
      return adminJson(
        { message: "This request cannot be marked received." },
        409
      );
    }
    if (
      data.action === "complete" &&
      (record.status !== "approved" ||
        !record.receivedAt ||
        !record.restockApplied)
    ) {
      return adminJson(
        { message: "The request must be received before completion." },
        409
      );
    }

    let updated: AdminReturnRequestRecord;
    if (data.action === "approve") {
      updated = await approveRequest(id, record, data);
    } else if (data.action === "reject") {
      updated = await rejectRequest(id, record, data);
    } else if (data.action === "receive") {
      updated = await receiveRequest(id, record, data);
    } else {
      updated = await completeRequest(id, record, data);
    }

    return adminJson({
      request: serializeAdminReturnRequest(updated),
    });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    if (error instanceof StockUnavailableError) {
      return adminJson(
        { message: "Exchange stock is unavailable." },
        409
      );
    }
    if (
      error instanceof ReturnRequestChangedError ||
      error instanceof TypeError
    ) {
      return adminJson(
        { message: error.message || "Invalid status update." },
        409
      );
    }
    console.error("PATCH /api/admin/return-requests/[id] error:", error);
    return adminJson(
      { message: "Failed to update return request." },
      500
    );
  }
}
