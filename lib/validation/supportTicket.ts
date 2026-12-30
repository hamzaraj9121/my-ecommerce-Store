import { z } from "zod";
import {
  SUPPORT_TICKET_CATEGORIES,
  SUPPORT_TICKET_PRIORITIES,
  SUPPORT_TICKET_STATUSES,
} from "../supportTicketConstants";

const orderIdSchema = z.string().regex(/^[a-f\d]{24}$/i);

export const createSupportTicketInputSchema = z
  .object({
    category: z.enum(SUPPORT_TICKET_CATEGORIES),
    subject: z.string().trim().min(3).max(150),
    description: z.string().trim().min(5).max(4000),
    orderId: orderIdSchema.optional(),
    name: z.string().trim().min(1).max(100).optional(),
    email: z.string().trim().email().max(254).optional(),
    confirmation: z.enum(["preview", "confirmed"]).default("preview"),
  })
  .strict();

export const customerTicketReplySchema = z
  .object({
    text: z.string().trim().min(1).max(4000),
  })
  .strict();

export const adminTicketUpdateSchema = z
  .object({
    message: z.string().trim().min(1).max(4000).optional(),
    status: z.enum(SUPPORT_TICKET_STATUSES).optional(),
    priority: z.enum(SUPPORT_TICKET_PRIORITIES).optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.message !== undefined ||
      value.status !== undefined ||
      value.priority !== undefined,
    { message: "Include a reply, status, or priority update." }
  );
