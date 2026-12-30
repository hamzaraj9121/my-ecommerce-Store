import { createHash, randomBytes } from "node:crypto";
import { checkAuthRateLimit } from "@/lib/auth/rateLimit";
import { connectDB } from "@/lib/mongoDB";
import Order from "@/models/order";
import SupportTicket, {
  SUPPORT_TICKET_STATUSES,
  type SupportTicketCategory,
  type SupportTicketPriority,
  type SupportTicketStatus,
} from "@/models/supportTicket";

const OPEN_STATUSES: SupportTicketStatus[] = [
  "open",
  "in_progress",
  "waiting_customer",
];
const TERMINAL_STATUSES: SupportTicketStatus[] = ["resolved", "closed"];

export class SupportTicketError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "SupportTicketError";
  }
}

export interface CreateSupportTicketData {
  userId: string | null;
  name: string;
  email: string;
  orderId?: string;
  category: SupportTicketCategory;
  subject: string;
  description: string;
}

export interface AdminTicketFilters {
  status?: SupportTicketStatus;
  category?: SupportTicketCategory;
  priority?: SupportTicketPriority;
  page: number;
  limit: number;
}

export interface SupportTicketRecord {
  _id: { toString(): string } | string;
  ticketNumber: string;
  userId?: { toString(): string } | string | null;
  name: string;
  email: string;
  orderId?: { toString(): string } | string | null;
  category: SupportTicketCategory;
  subject: string;
  description: string;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  messages: Array<{
    sender: "customer" | "admin";
    text: string;
    createdAt: Date | string;
  }>;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function hash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function normalizedText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function getActiveDedupeKey(input: CreateSupportTicketData): string {
  const owner = input.userId
    ? `user:${input.userId}`
    : `guest:${input.email.trim().toLowerCase()}`;
  return hash(
    JSON.stringify([
      owner,
      input.orderId ?? "",
      input.category,
      normalizedText(input.subject),
      normalizedText(input.description),
    ])
  );
}

function serializeMessages(
  messages: SupportTicketRecord["messages"] = []
) {
  return messages.map((message) => ({
    sender: message.sender,
    text: message.text,
    createdAt: message.createdAt,
  }));
}

export function serializeSupportTicket(ticket: SupportTicketRecord) {
  return {
    id: String(ticket._id),
    ticketNumber: ticket.ticketNumber,
    userId: ticket.userId ? String(ticket.userId) : null,
    name: ticket.name,
    email: ticket.email,
    orderId: ticket.orderId ? String(ticket.orderId) : null,
    category: ticket.category,
    subject: ticket.subject,
    description: ticket.description,
    priority: ticket.priority,
    status: ticket.status,
    messages: serializeMessages(ticket.messages),
    createdAt: ticket.createdAt ?? null,
    updatedAt: ticket.updatedAt ?? null,
  };
}

function serializeSupportTicketSummary(ticket: SupportTicketRecord) {
  const latestMessage = ticket.messages?.at(-1);
  return {
    id: String(ticket._id),
    ticketNumber: ticket.ticketNumber,
    name: ticket.name,
    email: ticket.email,
    category: ticket.category,
    subject: ticket.subject,
    priority: ticket.priority,
    status: ticket.status,
    latestReply: latestMessage
      ? {
          sender: latestMessage.sender,
          text: latestMessage.text,
          createdAt: latestMessage.createdAt,
        }
      : null,
    createdAt: ticket.createdAt ?? null,
    updatedAt: ticket.updatedAt ?? null,
  };
}

async function findActiveDuplicate(key: string) {
  return SupportTicket.findOne({
    activeDedupeKey: key,
    status: { $in: OPEN_STATUSES },
  })
    .select("+activeDedupeKey")
    .lean()
    .exec();
}

function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

async function enforceCreationRateLimit(
  input: CreateSupportTicketData,
  request: Request
): Promise<void> {
  const ipKey = `support-ticket:ip:${hash(getClientIp(request))}`;
  const keys = input.userId
    ? [
        { key: `support-ticket:user:${input.userId}`, limit: 3 },
        { key: ipKey, limit: 5 },
      ]
    : [
        { key: ipKey, limit: 2 },
        {
          key: `support-ticket:guest-email:${hash(input.email.toLowerCase())}`,
          limit: 2,
        },
      ];

  const results = await Promise.all(
    keys.map(({ key, limit }) =>
      checkAuthRateLimit(key, { limit, windowMs: 60 * 60 * 1000 })
    )
  );
  if (results.some((result) => !result.allowed)) {
    throw new SupportTicketError(
      "Too many support tickets were submitted. Please try again later.",
      429
    );
  }
}

export async function createSupportTicket(
  input: CreateSupportTicketData,
  request: Request
) {
  await connectDB();

  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!input.userId && (!name || !email)) {
    throw new SupportTicketError(
      "Name and email are required to create a guest ticket.",
      400
    );
  }

  if (input.orderId) {
    if (!input.userId) {
      throw new SupportTicketError(
        "Sign in to link an order to your ticket.",
        403
      );
    }
    if (!/^[a-f\d]{24}$/i.test(input.orderId)) {
      throw new SupportTicketError("Invalid order ID.", 400);
    }
    const ownedOrder = await Order.exists({
      _id: input.orderId,
      userId: input.userId,
    });
    if (!ownedOrder) {
      throw new SupportTicketError("Order not found.", 404);
    }
  }

  const normalizedInput = { ...input, name, email };
  const dedupeKey = getActiveDedupeKey(normalizedInput);
  const duplicate = await findActiveDuplicate(dedupeKey);
  if (duplicate) {
    return {
      ticket: serializeSupportTicket(
        duplicate as unknown as SupportTicketRecord
      ),
      duplicate: true,
    };
  }

  await enforceCreationRateLimit(normalizedInput, request);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const ticket = await SupportTicket.create({
        ticketNumber: `CLX-${new Date().getFullYear()}-${randomBytes(4)
          .toString("hex")
          .toUpperCase()}`,
        userId: input.userId,
        name,
        email,
        orderId: input.orderId ?? null,
        category: input.category,
        subject: input.subject,
        description: input.description,
        priority: "normal",
        status: "open",
        messages: [{ sender: "customer", text: input.description }],
        activeDedupeKey: dedupeKey,
      });

      return {
        ticket: serializeSupportTicket(
          ticket.toObject() as unknown as SupportTicketRecord
        ),
        duplicate: false,
      };
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw error;
      }

      const racedDuplicate = await findActiveDuplicate(dedupeKey);
      if (racedDuplicate) {
        return {
          ticket: serializeSupportTicket(
            racedDuplicate as unknown as SupportTicketRecord
          ),
          duplicate: true,
        };
      }
      if (attempt === 2) {
        throw error;
      }
    }
  }

  throw new Error("Unable to allocate a unique support ticket number.");
}

export async function listCustomerTickets(
  userId: string,
  page = 1,
  limit = 20
) {
  await connectDB();
  const filter = { userId };
  const [tickets, total] = await Promise.all([
    SupportTicket.find(filter)
      .select("ticketNumber category subject priority status messages createdAt updatedAt")
      .sort({ updatedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
      .exec(),
    SupportTicket.countDocuments(filter).exec(),
  ]);
  return {
    tickets: tickets.map((ticket) =>
      serializeSupportTicketSummary(ticket as unknown as SupportTicketRecord)
    ),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function findCustomerTicket(id: string, userId: string) {
  await connectDB();
  const ticket = await SupportTicket.findOne({ _id: id, userId }).lean().exec();
  return ticket
    ? serializeSupportTicket(ticket as unknown as SupportTicketRecord)
    : null;
}

export async function findAdminTicket(id: string) {
  await connectDB();
  const ticket = await SupportTicket.findById(id).lean().exec();
  return ticket
    ? serializeSupportTicket(ticket as unknown as SupportTicketRecord)
    : null;
}

export async function listAdminTickets(filters: AdminTicketFilters) {
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (filters.status) filter.status = filters.status;
  if (filters.category) filter.category = filters.category;
  if (filters.priority) filter.priority = filters.priority;

  const [tickets, total] = await Promise.all([
    SupportTicket.find(filter)
      .select("ticketNumber name email category subject priority status createdAt updatedAt")
      .sort({ updatedAt: -1, _id: -1 })
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .lean()
      .exec(),
    SupportTicket.countDocuments(filter).exec(),
  ]);

  return {
    tickets: tickets.map((ticket) =>
      serializeSupportTicketSummary(ticket as unknown as SupportTicketRecord)
    ),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export async function addCustomerTicketReply(
  id: string,
  userId: string,
  text: string
) {
  await connectDB();
  const existing = await SupportTicket.findOne({ _id: id, userId })
    .select("status")
    .lean()
    .exec();
  if (!existing) return null;
  if (TERMINAL_STATUSES.includes(existing.status as SupportTicketStatus)) {
    throw new SupportTicketError(
      "This ticket is closed and cannot receive new replies.",
      409
    );
  }

  const ticket = await SupportTicket.findOneAndUpdate(
    {
      _id: id,
      userId,
      status: { $in: OPEN_STATUSES },
    },
    {
      $push: {
        messages: { sender: "customer", text, createdAt: new Date() },
      },
    },
    { new: true, runValidators: true }
  )
    .lean()
    .exec();

  return ticket
    ? serializeSupportTicket(ticket as unknown as SupportTicketRecord)
    : null;
}

export async function updateAdminTicket(
  id: string,
  data: {
    message?: string;
    status?: SupportTicketStatus;
    priority?: SupportTicketPriority;
  }
) {
  await connectDB();
  const existing = await SupportTicket.findById(id)
    .select("+activeDedupeKey userId name email orderId category subject description status")
    .lean()
    .exec();
  if (!existing) return null;

  const set: Record<string, unknown> = {};
  const update: Record<string, unknown> = {};
  if (data.status) {
    set.status = data.status;
    if (TERMINAL_STATUSES.includes(data.status)) {
      update.$unset = { activeDedupeKey: 1 };
    } else {
      set.activeDedupeKey =
        existing.activeDedupeKey ??
        getActiveDedupeKey({
          userId: existing.userId ? String(existing.userId) : null,
          name: existing.name,
          email: existing.email,
          orderId: existing.orderId ? String(existing.orderId) : undefined,
          category: existing.category,
          subject: existing.subject,
          description: existing.description,
        });
    }
  }
  if (data.priority) set.priority = data.priority;
  if (Object.keys(set).length > 0) update.$set = set;
  if (data.message) {
    update.$push = {
      messages: {
        sender: "admin",
        text: data.message,
        createdAt: new Date(),
      },
    };
  }

  try {
    const ticket = await SupportTicket.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    })
      .lean()
      .exec();
    return ticket
      ? serializeSupportTicket(ticket as unknown as SupportTicketRecord)
      : null;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new SupportTicketError(
        "A similar active ticket already exists; resolve it before reopening this ticket.",
        409
      );
    }
    throw error;
  }
}

export function isSupportTicketStatus(
  value: string
): value is SupportTicketStatus {
  return (SUPPORT_TICKET_STATUSES as readonly string[]).includes(value);
}
