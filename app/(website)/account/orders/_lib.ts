import { headers } from "next/headers";

export interface CustomerOrderItem {
  productId: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  quantity: number;
  size: string;
  color: string;
}

export interface CustomerOrder {
  id: string;
  createdAt: string | null;
  deliveredAt: string | null;
  orderStatus: string;
  items: CustomerOrderItem[];
  subtotal: number;
  total: number;
  shippingMethod: string;
  shippingPrice: number;
  paymentMethod: string;
  returnEligible: boolean;
  returnWindowEndsAt: string | null;
  returnRequest: {
    id: string;
    type: "return" | "exchange";
    status: "pending" | "approved" | "rejected" | "received" | "completed";
    createdAt: string | null;
    adminNote: string;
  } | null;
  customer?: {
    fullName: string;
    phoneNumber: string;
    email: string;
    address: string;
    city: string;
    postalCode: string;
    orderNote: string;
  };
}

export interface CustomerOrdersResponse {
  orders: CustomerOrder[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CustomerOrderResponse {
  order: CustomerOrder;
}

export type ReturnOrderItem = CustomerOrderItem;

export interface ReturnEligibilityResponse {
  eligible: boolean;
  reason?: string;
  order?: {
    id: string;
    deliveredAt: string | null;
    returnWindowEndsAt: string;
    items: ReturnOrderItem[];
  };
  request?: {
    id: string;
    type: "return" | "exchange";
    status: "pending" | "approved" | "rejected" | "received" | "completed";
    createdAt: string | null;
    adminNote: string;
  };
}

export interface ReturnRequestSubmitResponse {
  request: {
    id: string;
    type: "return" | "exchange";
    status: "pending" | "approved" | "rejected" | "received" | "completed";
    createdAt: string | null;
  };
}

export interface CustomerApiResult<T> {
  status: number;
  data: T;
}

function getRequestOrigin(headerStore: Headers): string {
  const host =
    headerStore.get("x-forwarded-host")?.split(",")[0]?.trim() ??
    headerStore.get("host")?.trim();
  if (!host) {
    throw new Error("Unable to determine the request host.");
  }

  const forwardedProtocol =
    headerStore.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol =
    forwardedProtocol ??
    (process.env.NODE_ENV === "development" ? "http" : "https");

  return `${protocol}://${host}`;
}

export async function fetchCustomerApi<T>(
  path: string
): Promise<CustomerApiResult<T>> {
  const headerStore = await headers();
  const response = await fetch(`${getRequestOrigin(headerStore)}${path}`, {
    cache: "no-store",
    headers: {
      cookie: headerStore.get("cookie") ?? "",
    },
  });

  let data: T;
  try {
    data = (await response.json()) as T;
  } catch {
    throw new Error("The order service returned an invalid response.");
  }

  return {
    status: response.status,
    data,
  };
}
