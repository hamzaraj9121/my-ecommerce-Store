import { NextResponse } from "next/server";
import mongoose from "mongoose";
import {
  CartError,
  deleteCartItem,
  getCartOwner,
  updateCartItem,
} from "@/lib/cart/serverCart";
import {
  OriginValidationError,
  validateRequestOrigin,
} from "@/lib/auth/origin";
import { validateCartQuantityInput } from "@/lib/validation/cart";

function cartJson(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

function parseItemId(value: string): string | null {
  return mongoose.isValidObjectId(value) ? value : null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    validateRequestOrigin(request);
    const { id } = await params;
    const itemId = parseItemId(id);
    if (!itemId) {
      return cartJson({ message: "Invalid cart item ID." }, 400);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return cartJson({ message: "Invalid request body." }, 400);
    }

    const validation = validateCartQuantityInput(body);
    if (!validation.data || validation.message) {
      return cartJson(
        { message: validation.message || "Invalid cart quantity." },
        400
      );
    }

    const owner = await getCartOwner(request);
    const result = await updateCartItem(owner, itemId, validation.data);
    return cartJson(result);
  } catch (error) {
    if (error instanceof CartError) {
      return cartJson({ message: error.message }, error.status);
    }
    if (error instanceof OriginValidationError) {
      return cartJson({ message: "Request origin is not allowed." }, 403);
    }

    console.error("PATCH /api/cart/items/[id] error:", error);
    return cartJson({ message: "Failed to update cart item." }, 500);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    validateRequestOrigin(request);
    const { id } = await params;
    const itemId = parseItemId(id);
    if (!itemId) {
      return cartJson({ message: "Invalid cart item ID." }, 400);
    }

    const owner = await getCartOwner(request);
    await deleteCartItem(owner, itemId);
    return cartJson({ message: "Cart item removed." });
  } catch (error) {
    if (error instanceof CartError) {
      return cartJson({ message: error.message }, error.status);
    }
    if (error instanceof OriginValidationError) {
      return cartJson({ message: "Request origin is not allowed." }, 403);
    }

    console.error("DELETE /api/cart/items/[id] error:", error);
    return cartJson({ message: "Failed to remove cart item." }, 500);
  }
}
