import { connectDB } from "@/lib/mongoDB";
import { requireCustomer } from "@/lib/auth/authorization";
import {
  customerJson,
  getCustomerAuthErrorResponse,
  RETURN_WINDOW_MS,
} from "../../_utils";
import {
  validateReturnRequestInput,
  type ReturnRequestItemInput,
} from "@/lib/returnRequests/validation";
import Order from "@/models/order";
import ReturnRequest, {
  type ReturnRequestStatus,
  type ReturnRequestType,
} from "@/models/returnRequest";

interface OrderItem {
  productId: string;
  name: string;
  slug: string;
  image?: string;
  price: number;
  quantity: number;
  size?: string;
  color?: string;
}

interface ReturnRequestRecord {
  _id: { toString(): string } | string;
  type: ReturnRequestType;
  status: ReturnRequestStatus;
  receivedAt?: Date | string | null;
  createdAt?: Date | string;
}

function serializeRequest(request: ReturnRequestRecord) {
  return {
    id: String(request._id),
    type: request.type,
    status:
      request.status === "approved" && request.receivedAt
        ? "received"
        : request.status,
    createdAt: request.createdAt ?? null,
  };
}

function getReturnWindow(deliveredAt: Date | string | null | undefined) {
  if (!deliveredAt) {
    return null;
  }
  const deliveredAtMs = new Date(deliveredAt).getTime();
  if (!Number.isFinite(deliveredAtMs)) {
    return null;
  }
  return {
    deliveredAtMs,
    windowEndsAtMs: deliveredAtMs + RETURN_WINDOW_MS,
  };
}

function getIneligibilityReason(
  orderStatus: string,
  deliveredAt: Date | string | null | undefined
): string | null {
  if (orderStatus !== "delivered") {
    return "not-delivered";
  }
  const window = getReturnWindow(deliveredAt);
  if (!window) {
    return "missing-delivery-date";
  }
  const now = Date.now();
  if (window.deliveredAtMs > now) {
    return "invalid-delivery-date";
  }
  if (now > window.windowEndsAtMs) {
    return "window-expired";
  }
  return null;
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function getItemKey(item: {
  productId: string;
  size?: string;
  color?: string;
}): string {
  return `${item.productId}|${item.size ?? ""}|${item.color ?? ""}`;
}

function validateQuantities(
  items: ReturnRequestItemInput[],
  orderItems: OrderItem[]
): string | null {
  const orderItemsByKey = new Map(
    orderItems.map((item) => [getItemKey(item), item])
  );
  const selectedKeys = new Set<string>();

  for (const item of items) {
    const key = getItemKey(item);
    if (selectedKeys.has(key)) {
      return "A selected item can only appear once.";
    }
    selectedKeys.add(key);

    const orderItem = orderItemsByKey.get(key);
    if (!orderItem || item.quantity > orderItem.quantity) {
      return "The requested quantity exceeds the purchased quantity.";
    }
  }

  return null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireCustomer(request);
    const { id } = await params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
      return customerJson({ message: "Invalid order ID." }, 400);
    }

    await connectDB();
    const order = await Order.findOne({
      _id: id,
      userId: session.user.id,
    })
      .select("_id orderStatus deliveredAt items")
      .lean()
      .exec();

    if (!order) {
      return customerJson({ message: "Order not found." }, 404);
    }

    const existingRequest = await ReturnRequest.findOne({
      orderId: id,
      userId: session.user.id,
    })
      .select("_id type status createdAt")
      .lean()
      .exec();

    if (existingRequest) {
      return customerJson({
        eligible: false,
        reason: "existing-request",
        request: serializeRequest(existingRequest as ReturnRequestRecord),
      });
    }

    const reason = getIneligibilityReason(
      order.orderStatus || "pending",
      order.deliveredAt
    );
    if (reason) {
      return customerJson({
        eligible: false,
        reason,
      });
    }

    const window = getReturnWindow(order.deliveredAt);
    if (!window) {
      return customerJson({
        eligible: false,
        reason: "missing-delivery-date",
      });
    }

    const orderItems = order.items as OrderItem[];
    return customerJson({
      eligible: true,
      order: {
        id: String(order._id),
        deliveredAt: order.deliveredAt ?? null,
        returnWindowEndsAt: new Date(window.windowEndsAtMs).toISOString(),
        items: orderItems.map((item) => ({
          productId: item.productId,
          name: item.name,
          slug: item.slug,
          image: item.image ?? "",
          price: item.price,
          quantity: item.quantity,
          size: item.size ?? "",
          color: item.color ?? "",
        })),
      },
    });
  } catch (error) {
    const authResponse = getCustomerAuthErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }

    console.error("GET /api/account/orders/[id]/return error:", error);
    return customerJson({ message: "Failed to load return eligibility." }, 500);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireCustomer(request);
    const { id } = await params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
      return customerJson({ message: "Invalid order ID." }, 400);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return customerJson({ message: "Invalid request body." }, 400);
    }

    const validation = validateReturnRequestInput(body);
    if (!validation.data || validation.message) {
      return customerJson(
        { message: validation.message || "Invalid return request." },
        400
      );
    }

    await connectDB();
    const order = await Order.findOne({
      _id: id,
      userId: session.user.id,
    })
      .select("_id orderStatus deliveredAt items")
      .lean()
      .exec();

    if (!order) {
      return customerJson({ message: "Order not found." }, 404);
    }

    const reason = getIneligibilityReason(
      order.orderStatus || "pending",
      order.deliveredAt
    );
    if (reason) {
      return customerJson(
        { message: "This order is not eligible for a return or exchange." },
        409
      );
    }

    const existingRequest = await ReturnRequest.exists({
      orderId: id,
      userId: session.user.id,
    });
    if (existingRequest) {
      return customerJson(
        { message: "A return request already exists for this order." },
        409
      );
    }

    const quantityError = validateQuantities(
      validation.data.items,
      order.items as OrderItem[]
    );
    if (quantityError) {
      return customerJson({ message: quantityError }, 400);
    }

    const now = new Date();
    try {
      const createdRequest = await ReturnRequest.create({
        orderId: id,
        userId: session.user.id,
        items: validation.data.items,
        type: validation.data.type,
        requestedSize: validation.data.requestedSize,
        requestedColor: validation.data.requestedColor,
        description: validation.data.description,
        images: [],
        status: "pending",
        statusHistory: [
          {
            status: "pending",
            createdAt: now,
            note: "Request submitted",
          },
        ],
      });

      return customerJson(
        {
          request: serializeRequest(
            createdRequest.toObject() as ReturnRequestRecord
          ),
        },
        201
      );
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return customerJson(
          { message: "A return request already exists for this order." },
          409
        );
      }
      throw error;
    }
  } catch (error) {
    const authResponse = getCustomerAuthErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }

    console.error("POST /api/account/orders/[id]/return error:", error);
    return customerJson({ message: "Failed to submit return request." }, 500);
  }
}
