export interface CartItemInput {
  productId: string;
  quantity: number;
  size: string;
  color: string;
}

export interface CartQuantityInput {
  quantity: number;
}

interface ValidationResult<T> {
  data: T | null;
  message: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(
  value: Record<string, unknown>,
  allowedKeys: readonly string[]
): boolean {
  return Object.keys(value).every((key) => allowedKeys.includes(key));
}

export function validateCartItemInput(
  value: unknown
): ValidationResult<CartItemInput> {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, ["productId", "quantity", "size", "color"])
  ) {
    return { data: null, message: "Cart item contains unsupported fields." };
  }

  const productId = value.productId;
  const quantity = value.quantity;
  const size = value.size === undefined ? "" : value.size;
  const color = value.color === undefined ? "" : value.color;

  if (
    typeof productId !== "string" ||
    !/^[a-f\d]{24}$/i.test(productId) ||
    typeof quantity !== "number" ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 20 ||
    typeof size !== "string" ||
    size.trim().length > 50 ||
    typeof color !== "string" ||
    color.trim().length > 50
  ) {
    return { data: null, message: "Cart item is invalid." };
  }

  return {
    data: {
      productId,
      quantity,
      size: size.trim(),
      color: color.trim(),
    },
    message: null,
  };
}

export function validateCartQuantityInput(
  value: unknown
): ValidationResult<CartQuantityInput> {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, ["quantity"]) ||
    typeof value.quantity !== "number" ||
    !Number.isInteger(value.quantity) ||
    value.quantity < 1 ||
    value.quantity > 20
  ) {
    return { data: null, message: "Cart quantity is invalid." };
  }

  return { data: { quantity: value.quantity }, message: null };
}

export function validateIdempotencyKey(
  value: string | null
): string | null {
  if (
    value === null ||
    value.trim().length < 8 ||
    value.trim().length > 128 ||
    !/^[A-Za-z0-9._:-]+$/.test(value.trim())
  ) {
    return null;
  }

  return value.trim();
}
