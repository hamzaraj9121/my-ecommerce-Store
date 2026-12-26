import {
  RETURN_REQUEST_REASONS,
  RETURN_REQUEST_TYPES,
  type ReturnRequestReason,
  type ReturnRequestType,
} from "@/models/returnRequest";

export interface ReturnRequestItemInput {
  productId: string;
  size: string;
  color: string;
  quantity: number;
  reason: ReturnRequestReason;
}

export interface ReturnRequestInput {
  type: ReturnRequestType;
  items: ReturnRequestItemInput[];
  requestedSize: string;
  requestedColor: string;
  description: string;
}

interface ReturnRequestValidation {
  data: ReturnRequestInput | null;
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

function parseString(
  value: unknown,
  maxLength: number,
  required = true
): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if ((required && !trimmed) || trimmed.length > maxLength) {
    return null;
  }
  return trimmed;
}

export function validateReturnRequestInput(
  value: unknown
): ReturnRequestValidation {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, [
      "type",
      "items",
      "requestedSize",
      "requestedColor",
      "description",
    ]) ||
    typeof value.type !== "string" ||
    !(RETURN_REQUEST_TYPES as readonly string[]).includes(value.type) ||
    !Array.isArray(value.items) ||
    value.items.length === 0 ||
    value.items.length > 100
  ) {
    return {
      data: null,
      message: "Return request data is invalid.",
    };
  }

  const items: ReturnRequestItemInput[] = [];
  for (const item of value.items) {
    if (
      !isRecord(item) ||
      !hasOnlyKeys(item, ["productId", "size", "color", "quantity", "reason"]) ||
      typeof item.productId !== "string" ||
      typeof item.size !== "string" ||
      typeof item.color !== "string" ||
      typeof item.quantity !== "number" ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      typeof item.reason !== "string" ||
      !(RETURN_REQUEST_REASONS as readonly string[]).includes(item.reason)
    ) {
      return {
        data: null,
        message: "One or more selected items are invalid.",
      };
    }

    const productId = item.productId.trim();
    const size = item.size.trim();
    const color = item.color.trim();
    if (
      !productId ||
      productId.length > 100 ||
      size.length > 100 ||
      color.length > 100
    ) {
      return {
        data: null,
        message: "One or more selected items are invalid.",
      };
    }

    items.push({
      productId,
      size,
      color,
      quantity: item.quantity,
      reason: item.reason as ReturnRequestReason,
    });
  }

  const requestedSize = parseString(value.requestedSize ?? "", 100, false);
  const requestedColor = parseString(value.requestedColor ?? "", 100, false);
  const description = parseString(value.description ?? "", 1000, false);
  if (
    requestedSize === null ||
    requestedColor === null ||
    description === null
  ) {
    return {
      data: null,
      message: "Return request details are invalid.",
    };
  }

  if (
    value.type === "exchange" &&
    !requestedSize &&
    !requestedColor
  ) {
    return {
      data: null,
      message: "An exchange requires a requested size or color.",
    };
  }

  return {
    data: {
      type: value.type as ReturnRequestType,
      items,
      requestedSize,
      requestedColor,
      description,
    },
    message: null,
  };
}
