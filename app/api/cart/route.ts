import { NextResponse } from "next/server";
import {
  CartError,
  getCartOwner,
  getCartResponse,
} from "@/lib/cart/serverCart";
import { OriginValidationError } from "@/lib/auth/origin";

export const dynamic = "force-dynamic";

function cartJson(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function GET(request: Request) {
  try {
    const owner = await getCartOwner(request);
    const cart = await getCartResponse(owner);
    return cartJson(cart);
  } catch (error) {
    if (error instanceof CartError) {
      return cartJson({ message: error.message }, error.status);
    }
    if (error instanceof OriginValidationError) {
      return cartJson({ message: "Request origin is not allowed." }, 403);
    }

    console.error("GET /api/cart error:", error);
    return cartJson({ message: "Failed to load cart." }, 500);
  }
}
