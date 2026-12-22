import { NextResponse } from "next/server";
import {
  addCartItem,
  CartError,
  getCartOwner,
} from "@/lib/cart/serverCart";
import {
  OriginValidationError,
  validateRequestOrigin,
} from "@/lib/auth/origin";
import {
  validateCartItemInput,
  validateIdempotencyKey,
} from "@/lib/validation/cart";

function cartJson(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(request: Request) {
  try {
    validateRequestOrigin(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return cartJson({ message: "Invalid request body." }, 400);
    }

    const validation = validateCartItemInput(body);
    if (!validation.data || validation.message) {
      return cartJson(
        { message: validation.message || "Invalid cart item." },
        400
      );
    }

    const idempotencyKey = validateIdempotencyKey(
      request.headers.get("Idempotency-Key")
    );
    if (!idempotencyKey) {
      return cartJson(
        { message: "A valid Idempotency-Key header is required." },
        400
      );
    }

    const owner = await getCartOwner(request);
    const result = await addCartItem(
      owner,
      validation.data,
      idempotencyKey
    );
    return cartJson(result, 201);
  } catch (error) {
    if (error instanceof CartError) {
      return cartJson({ message: error.message }, error.status);
    }
    if (error instanceof OriginValidationError) {
      return cartJson({ message: "Request origin is not allowed." }, 403);
    }

    console.error("POST /api/cart/items error:", error);
    return cartJson({ message: "Failed to add cart item." }, 500);
  }
}
