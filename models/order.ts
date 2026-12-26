import mongoose, { Schema } from "mongoose";

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

const orderItemSchema = new Schema(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    image: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    size: { type: String, default: "" },
    color: { type: String, default: "" },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    // null for guest orders; populated for authenticated customer orders
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true, // regular index for authenticated customer order lookups
    },
    customer: {
      fullName: { type: String, required: true, trim: true },
      phoneNumber: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      postalCode: { type: String, required: true, trim: true },
      orderNote: { type: String, default: "", trim: true },
    },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    shippingMethod: { type: String, required: true },
    shippingPrice: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, required: true },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    idempotencyRequestHash: {
      type: String,
      default: "",
    },
    stockRestored: {
      type: Boolean,
      default: false,
    },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: "pending",
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

export default Order;
