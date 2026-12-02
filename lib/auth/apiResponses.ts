import { NextResponse } from "next/server";
import {
  AuthenticationError,
  AuthorizationError,
} from "@/lib/auth/authorization";
import { OriginValidationError } from "@/lib/auth/origin";

export function getAdminRequestErrorResponse(
  error: unknown
): NextResponse | null {
  if (error instanceof AuthenticationError) {
    return NextResponse.json(
      { message: "Authentication required." },
      { status: 401 }
    );
  }

  if (error instanceof AuthorizationError || error instanceof OriginValidationError) {
    return NextResponse.json(
      {
        message:
          error instanceof OriginValidationError
            ? "Request origin is not allowed."
            : "Forbidden.",
      },
      { status: 403 }
    );
  }

  return null;
}
