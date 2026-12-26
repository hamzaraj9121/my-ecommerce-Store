import { NextResponse } from "next/server";
import type {
  ReturnRequestStatus,
  ReturnRequestType,
} from "@/models/returnRequest";

export interface AdminReturnRequestRecord {
  _id: { toString(): string } | string;
  orderId: { toString(): string } | string;
  userId: { toString(): string } | string;
  type: ReturnRequestType;
  status: ReturnRequestStatus;
  items: Array<{
    productId: string;
    size: string;
    color: string;
    quantity: number;
    reason: string;
    resellable?: boolean | null;
  }>;
  requestedSize?: string;
  requestedColor?: string;
  description?: string;
  statusHistory?: Array<{
    status: ReturnRequestStatus;
    createdAt: Date | string;
    note?: string;
  }>;
  approvedAt?: Date | string | null;
  rejectedAt?: Date | string | null;
  receivedAt?: Date | string | null;
  completedAt?: Date | string | null;
  outcome?: "refunded" | "exchanged" | null;
  refundMethod?: string;
  refundedAt?: Date | string | null;
  adminNote?: string;
  exchangeStockReserved?: boolean;
  exchangeStockReleased?: boolean;
  restockApplied?: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export function adminJson(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export function serializeAdminReturnRequest(
  request: AdminReturnRequestRecord
) {
  return {
    id: String(request._id),
    orderId: String(request.orderId),
    userId: String(request.userId),
    type: request.type,
    status:
      request.status === "approved" && request.receivedAt
        ? "received"
        : request.status,
    items: request.items,
    requestedSize: request.requestedSize ?? "",
    requestedColor: request.requestedColor ?? "",
    description: request.description ?? "",
    statusHistory: (request.statusHistory ?? []).map((entry) => ({
      status: entry.status,
      createdAt: entry.createdAt,
      note: entry.note ?? "",
    })),
    approvedAt: request.approvedAt ?? null,
    rejectedAt: request.rejectedAt ?? null,
    receivedAt: request.receivedAt ?? null,
    completedAt: request.completedAt ?? null,
    outcome: request.outcome ?? null,
    refundMethod: request.refundMethod ?? "",
    refundedAt: request.refundedAt ?? null,
    adminNote: request.adminNote ?? "",
    exchangeStockReserved: request.exchangeStockReserved ?? false,
    exchangeStockReleased: request.exchangeStockReleased ?? false,
    restockApplied: request.restockApplied ?? false,
    createdAt: request.createdAt ?? null,
    updatedAt: request.updatedAt ?? null,
  };
}
