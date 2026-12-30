import mongoose, { Schema } from "mongoose";
import {
  SUPPORT_TICKET_CATEGORIES,
  SUPPORT_TICKET_PRIORITIES,
  SUPPORT_TICKET_STATUSES,
} from "@/lib/supportTicketConstants";

export {
  SUPPORT_TICKET_CATEGORIES,
  SUPPORT_TICKET_PRIORITIES,
  SUPPORT_TICKET_STATUSES,
};
export type {
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
  SupportTicketSender,
} from "@/lib/supportTicketConstants";

const supportTicketMessageSchema = new Schema(
  {
    sender: {
      type: String,
      enum: ["customer", "admin"],
      required: true,
    },
    text: { type: String, required: true, trim: true, maxlength: 4000 },
    createdAt: { type: Date, default: Date.now, required: true },
  },
  { _id: false }
);

const supportTicketSchema = new Schema(
  {
    ticketNumber: { type: String, required: true, unique: true, index: true },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null,
      index: true,
    },
    category: {
      type: String,
      enum: SUPPORT_TICKET_CATEGORIES,
      required: true,
    },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    priority: {
      type: String,
      enum: SUPPORT_TICKET_PRIORITIES,
      default: "normal",
      required: true,
    },
    status: {
      type: String,
      enum: SUPPORT_TICKET_STATUSES,
      default: "open",
      required: true,
      index: true,
    },
    messages: { type: [supportTicketMessageSchema], default: [] },
    activeDedupeKey: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
    },
  },
  { timestamps: true }
);

supportTicketSchema.index({ userId: 1, createdAt: -1 });
supportTicketSchema.index({
  status: 1,
  category: 1,
  priority: 1,
  createdAt: -1,
});

const SupportTicket =
  mongoose.models.SupportTicket ||
  mongoose.model("SupportTicket", supportTicketSchema);

export default SupportTicket;
