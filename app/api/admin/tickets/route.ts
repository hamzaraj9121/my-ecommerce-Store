import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { validateRequestOriginForRead } from "@/lib/auth/origin";
import {
  SUPPORT_TICKET_CATEGORIES,
  SUPPORT_TICKET_PRIORITIES,
  SUPPORT_TICKET_STATUSES,
} from "@/models/supportTicket";
import {
  listAdminTickets,
  type AdminTicketFilters,
} from "@/lib/supportTickets";
import { adminJson } from "../return-requests/_utils";

function parseFilters(searchParams: URLSearchParams): AdminTicketFilters | null {
  for (const key of searchParams.keys()) {
    if (!["page", "limit", "status", "category", "priority"].includes(key)) {
      return null;
    }
    if (searchParams.getAll(key).length > 1) return null;
  }

  const pageValue = searchParams.get("page") ?? "1";
  const limitValue = searchParams.get("limit") ?? "20";
  if (!/^[1-9]\d*$/.test(pageValue) || !/^[1-9]\d*$/.test(limitValue)) {
    return null;
  }
  const page = Number(pageValue);
  const limit = Number(limitValue);
  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    limit > 50 ||
    (page - 1) * limit > 100_000
  ) {
    return null;
  }

  const status = searchParams.get("status") || undefined;
  const category = searchParams.get("category") || undefined;
  const priority = searchParams.get("priority") || undefined;
  if (
    (status &&
      !(SUPPORT_TICKET_STATUSES as readonly string[]).includes(status)) ||
    (category &&
      !(SUPPORT_TICKET_CATEGORIES as readonly string[]).includes(category)) ||
    (priority &&
      !(SUPPORT_TICKET_PRIORITIES as readonly string[]).includes(priority))
  ) {
    return null;
  }

  return {
    page,
    limit,
    status: status as AdminTicketFilters["status"],
    category: category as AdminTicketFilters["category"],
    priority: priority as AdminTicketFilters["priority"],
  };
}

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    validateRequestOriginForRead(request);
    const filters = parseFilters(new URL(request.url).searchParams);
    if (!filters) {
      return adminJson({ message: "Invalid ticket filters." }, 400);
    }
    return adminJson(await listAdminTickets(filters));
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("GET /api/admin/tickets error:", error);
    return adminJson({ message: "Failed to load support tickets." }, 500);
  }
}
