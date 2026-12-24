export interface ClientCartItem {
  id: string;
  productId: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  quantity: number;
  size: string;
  color: string;
  maxQuantity: number;
  available: boolean;
}

export interface ClientCartResponse {
  owner: "guest" | "customer";
  items: ClientCartItem[];
  warnings: string[];
}

export interface ClientCartMutation {
  item: ClientCartItem;
  warnings: string[];
}

export class CartApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CartApiError";
    this.status = status;
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new CartApiError("The cart server returned an invalid response.", 502);
  }

  if (!response.ok) {
    const message =
      typeof body === "object" &&
      body !== null &&
      "message" in body &&
      typeof body.message === "string"
        ? body.message
        : "The cart request failed.";
    throw new CartApiError(message, response.status);
  }

  return body as T;
}

export async function getServerCart(): Promise<ClientCartResponse> {
  const response = await fetch("/api/cart", {
    cache: "no-store",
    credentials: "same-origin",
  });
  return parseResponse<ClientCartResponse>(response);
}

export async function addServerCartItem(input: {
  productId: string;
  quantity: number;
  size: string;
  color: string;
}, idempotencyKey: string): Promise<ClientCartMutation> {
  const response = await fetch("/api/cart/items", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(input),
  });
  return parseResponse<ClientCartMutation>(response);
}

export async function updateServerCartItem(
  itemId: string,
  quantity: number
): Promise<ClientCartMutation> {
  const response = await fetch(`/api/cart/items/${itemId}`, {
    method: "PATCH",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quantity }),
  });
  return parseResponse<ClientCartMutation>(response);
}

export async function deleteServerCartItem(itemId: string): Promise<void> {
  const response = await fetch(`/api/cart/items/${itemId}`, {
    method: "DELETE",
    credentials: "same-origin",
  });
  await parseResponse<{ message: string }>(response);
}
