import mongoose, { Schema } from "mongoose";

export const RETURN_REQUEST_TYPES = ["return", "exchange"] as const;
export const RETURN_REQUEST_REASONS = [
  "damaged",
  "wrong item",
  "size issue",
  "defective",
  "other",
] as const;
export const RETURN_REQUEST_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "received",
  "completed",
] as const;

export type ReturnRequestType = (typeof RETURN_REQUEST_TYPES)[number];
export type ReturnRequestReason = (typeof RETURN_REQUEST_REASONS)[number];
export type ReturnRequestStatus = (typeof RETURN_REQUEST_STATUSES)[number];

const returnRequestItemSchema = new Schema(
  {
    productId: { type: String, required: true },
    size: { type: String, default: "" },
    color: { type: String, default: "" },
    quantity: { type: Number, required: true, min: 1 },
    reason: {
      type: String,
      enum: RETURN_REQUEST_REASONS,
      required: true,
    },
    resellable: {
      type: Boolean,
      default: null,
    },
  },
  { _id: false }
);

const statusHistorySchema = new Schema(
  {
    status: {
      type: String,
      enum: RETURN_REQUEST_STATUSES,
      required: true,
    },
    createdAt: { type: Date, required: true },
    note: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const returnRequestSchema = new Schema(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    items: {
      type: [returnRequestItemSchema],
      required: true,
      validate: [
        (items: unknown[]) => items.length > 0,
        "At least one item is required.",
      ],
    },
    type: {
      type: String,
      enum: RETURN_REQUEST_TYPES,
      required: true,
    },
    requestedSize: { type: String, default: "", trim: true },
    requestedColor: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },
    images: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: RETURN_REQUEST_STATUSES,
      default: "pending",
    },
    statusHistory: {
      type: [statusHistorySchema],
      required: true,
    },
    approvedAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
    receivedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    outcome: {
      type: String,
      enum: ["refunded", "exchanged"],
      default: null,
    },
    refundMethod: { type: String, default: "", trim: true },
    refundedAt: { type: Date, default: null },
    adminNote: { type: String, default: "", trim: true },
    exchangeStockReserved: { type: Boolean, default: false },
    exchangeStockReleased: { type: Boolean, default: false },
    restockApplied: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const ReturnRequest =
  mongoose.models.ReturnRequest ||
  mongoose.model("ReturnRequest", returnRequestSchema);

export default ReturnRequest;
