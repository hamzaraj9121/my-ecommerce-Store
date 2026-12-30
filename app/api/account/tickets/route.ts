import { requireCustomer } from "@/lib/auth/authorization";
import {
  customerJson,
  getCustomerAuthErrorResponse,
} from "../orders/_utils";
import { listCustomerTickets } from "@/lib/supportTickets";

function parsePagination(searchParams: URLSearchParams) {
  for (const key of searchParams.keys()) {
    if (
      (key !== "page" && key !== "limit") ||
      searchParams.getAll(key).length > 1
    ) {
      return null;
    }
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
  return { page, limit };
}

export async function GET(request: Request) {
  try {
    const session = await requireCustomer(request);
    const pagination = parsePagination(
      new URL(request.url).searchParams
    );
    if (!pagination) {
      return customerJson({ message: "Invalid ticket pagination." }, 400);
    }

    return customerJson(
      await listCustomerTickets(
        session.user.id,
        pagination.page,
        pagination.limit
      )
    );
  } catch (error) {
    const authResponse = getCustomerAuthErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("GET /api/account/tickets error:", error);
    return customerJson({ message: "Failed to load support tickets." }, 500);
  }
}
