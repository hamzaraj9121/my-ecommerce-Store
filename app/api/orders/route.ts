import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoDB";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { getSession } from "@/lib/auth/session";
import {
  OriginValidationError,
  validateRequestOrigin,
} from "@/lib/auth/origin";
import { checkAuthRateLimit } from "@/lib/auth/rateLimit";
import {
  CheckoutError,
  createCheckoutOrder,
} from "@/lib/checkout/createOrder";
import Order from "@/models/order";

function serializeOrder(order: Record<string, unknown>) {
  const subtotal = Number(order.subtotal) || 0;
  const shippingPrice = Number(order.shippingPrice) || 0;

  return {
    ...order,
    _id: String(order._id),
    total: Number(order.total) || subtotal + shippingPrice,
    orderStatus: order.orderStatus || order.status || "pending",
  };
}

interface OrderPagination {
  page: number;
  limit: number;
  skip: number;
}

function parseOrderPagination(
  searchParams: URLSearchParams
): OrderPagination | null {
  for (const key of searchParams.keys()) {
    if (key !== "page" && key !== "limit") {
      return null;
    }
  }

  function parseValue(
    name: "page" | "limit",
    fallback: number
  ): number | null {
    const values = searchParams.getAll(name);
    if (values.length > 1) {
      return null;
    }
    if (values.length === 0) {
      return fallback;
    }

    const value = values[0];
    if (!/^[1-9]\d*$/.test(value)) {
      return null;
    }

    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }

  const page = parseValue("page", 1);
  const limit = parseValue("limit", 20);
  if (page === null || limit === null || limit > 50) {
    return null;
  }

  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(skip) || skip > 100_000) {
    return null;
  }

  return { page, limit, skip };
}

function getGuestRateLimitKey(request: Request): string {
  const forwardedFor = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const clientIp =
    forwardedFor || request.headers.get("x-real-ip")?.trim() || "unknown";
  const ipHash = createHash("sha256").update(clientIp).digest("hex");
  return `guest-order:${ipHash}`;
}

export async function GET(request: Request) {
  try {
    await requireAdmin(request);

    const pagination = parseOrderPagination(
      new URL(request.url).searchParams
    );
    if (!pagination) {
      return NextResponse.json(
        { message: "Invalid order pagination parameters." },
        { status: 400 }
      );
    }

    await connectDB();
    const [orders, total] = await Promise.all([
      Order.find()
        .sort({ createdAt: -1, _id: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean()
        .exec(),
      Order.countDocuments().exec(),
    ]);

    return NextResponse.json(
      {
        orders: orders.map((order) => serializeOrder(order)),
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          totalPages: Math.ceil(total / pagination.limit),
        },
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }

    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { message: "Failed to load orders" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    validateRequestOrigin(request);

    const session = await getSession(request);
    if (!session) {
      const rateLimit = await checkAuthRateLimit(
        getGuestRateLimitKey(request)
      );
      if (!rateLimit.allowed) {
        const retryAfter = Math.max(
          1,
          Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
        );
        return NextResponse.json(
          { message: "Too many guest orders. Try again later." },
          {
            status: 429,
            headers: { "Retry-After": String(retryAfter) },
          }
        );
      }
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    const result = await createCheckoutOrder(
      request,
      body,
      request.headers.get("Idempotency-Key")
    );

    return NextResponse.json(
      {
        message: result.idempotent
          ? "Order already placed."
          : "Order placed successfully",
        ...result,
      },
      {
        status: result.idempotent ? 200 : 201,
        headers: { "Cache-Control": "private, no-store" },
      }
    );
  } catch (error) {
    if (error instanceof OriginValidationError) {
      return NextResponse.json(
        { message: "Request origin is not allowed." },
        { status: 403 }
      );
    }
    if (error instanceof CheckoutError) {
      return NextResponse.json(
        { message: error.message },
        { status: error.status }
      );
    }

    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { message: "Failed to place order" },
      { status: 500 }
    );
  }
}
