export const SUPPORT_TICKET_CATEGORIES = [
  "order",
  "delivery",
  "return_exchange",
  "payment",
  "product",
  "other",
] as const;

export const SUPPORT_TICKET_PRIORITIES = ["low", "normal", "high"] as const;

export const SUPPORT_TICKET_STATUSES = [
  "open",
  "in_progress",
  "waiting_customer",
  "resolved",
  "closed",
] as const;

export type SupportTicketCategory =
  (typeof SUPPORT_TICKET_CATEGORIES)[number];
export type SupportTicketPriority =
  (typeof SUPPORT_TICKET_PRIORITIES)[number];
export type SupportTicketStatus = (typeof SUPPORT_TICKET_STATUSES)[number];
export type SupportTicketSender = "customer" | "admin";
