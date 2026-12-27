import { NextResponse } from "next/server";
import {
    AuthenticationError,
    AuthorizationError,
} from "@/lib/auth/authorization";
import { RETURN_WINDOW_MS } from "@/lib/store/policies";

export { RETURN_WINDOW_MS };

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const MAX_OFFSET = 100_000;

export const CUSTOMER_ORDER_FIELDS =
    "_id createdAt orderStatus status items.productId items.name items.slug items.image items.price items.quantity items.size items.color subtotal total shippingMethod shippingPrice paymentMethod";

export const CUSTOMER_ORDER_DETAIL_FIELDS =
    `${CUSTOMER_ORDER_FIELDS} deliveredAt customer.fullName customer.phoneNumber customer.email customer.address customer.city customer.postalCode customer.orderNote`;

export function customerJson(body: unknown, status = 200): NextResponse {
    return NextResponse.json(body, {
        status,
        headers: { "Cache-Control": "private, no-store" },
    });
}

export interface OrderPagination {
    page: number;
    limit: number;
    skip: number;
}

interface CustomerOrderItem {
    productId: string;
    name: string;
    slug: string;
    image?: string;
    price: number;
    quantity: number;
    size?: string;
    color?: string;
}

interface CustomerOrderRecord {
    _id: { toString(): string } | string;
    createdAt?: Date | string;
    deliveredAt?: Date | string | null;
    orderStatus?: string;
    status?: string;
    items?: CustomerOrderItem[];
    subtotal?: number;
    total?: number;
    shippingMethod?: string;
    shippingPrice?: number;
    paymentMethod?: string;
    customer?: {
        fullName?: string;
        phoneNumber?: string;
        email?: string;
        address?: string;
        city?: string;
        postalCode?: string;
        orderNote?: string;
    };
}

export function parseOrderPagination(searchParams: URLSearchParams): OrderPagination | null {
    for (const key of searchParams.keys()) {
        if (key !== "page" && key !== "limit") {
            return null;
        }
    }

    function parseValue(name: "page" | "limit", fallback: number): number | null {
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

    const page = parseValue("page", DEFAULT_PAGE);
    const limit = parseValue("limit", DEFAULT_LIMIT);
    if (page === null || limit === null || limit > MAX_LIMIT) {
        return null;
    }

    const skip = (page - 1) * limit;
    if (!Number.isSafeInteger(skip) || skip > MAX_OFFSET) {
        return null;
    }

    return { page, limit, skip };
}

export function serializeCustomerOrder(order: CustomerOrderRecord) {
    const subtotal = Number(order.subtotal) || 0;
    const shippingPrice = Number(order.shippingPrice) || 0;

    return {
        id: String(order._id),
        createdAt: order.createdAt ?? null,
        deliveredAt: order.deliveredAt ?? null,
        orderStatus: order.orderStatus || order.status || "pending",
        items: (order.items ?? []).map((item) => ({
            productId: item.productId,
            name: item.name,
            slug: item.slug,
            image: item.image ?? "",
            price: item.price,
            quantity: item.quantity,
            size: item.size ?? "",
            color: item.color ?? "",
        })),
        subtotal,
        total: Number(order.total) || subtotal + shippingPrice,
        shippingMethod: order.shippingMethod ?? "",
        shippingPrice,
        paymentMethod: order.paymentMethod ?? "",
    };
}

export function serializeCustomerOrderDetail(order: CustomerOrderRecord) {
    const deliveredAtMs = order.deliveredAt
        ? new Date(order.deliveredAt).getTime()
        : null;
    const now = Date.now();
    const returnWindowEndsAt =
        deliveredAtMs !== null && Number.isFinite(deliveredAtMs)
            ? new Date(deliveredAtMs + RETURN_WINDOW_MS).toISOString()
            : null;
    const returnEligible =
        (order.orderStatus || order.status || "pending") === "delivered" &&
        deliveredAtMs !== null &&
        Number.isFinite(deliveredAtMs) &&
        deliveredAtMs <= now &&
        now <= deliveredAtMs + RETURN_WINDOW_MS;

    return {
        ...serializeCustomerOrder(order),
        returnEligible,
        returnWindowEndsAt,
        customer: {
            fullName: order.customer?.fullName ?? "",
            phoneNumber: order.customer?.phoneNumber ?? "",
            email: order.customer?.email ?? "",
            address: order.customer?.address ?? "",
            city: order.customer?.city ?? "",
            postalCode: order.customer?.postalCode ?? "",
            orderNote: order.customer?.orderNote ?? "",
        },
    };
}

export function getCustomerAuthErrorResponse(error: unknown): NextResponse | null {
    if (error instanceof AuthenticationError) {
        return customerJson({ message: "Authentication required" }, 401);
    }
    if (error instanceof AuthorizationError) {
        return customerJson({ message: "Forbidden" }, 403);
    }

    return null;
}
