import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { validateRequestOrigin } from "@/lib/auth/origin";
import { createProductImageUploadSignature } from "@/lib/cloudinary";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    validateRequestOrigin(request);

    return NextResponse.json(createProductImageUploadSignature(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }

    console.error("POST /api/admin/cloudinary/signature error:", error);
    return NextResponse.json(
      { message: "Failed to create a Cloudinary upload signature." },
      { status: 500 }
    );
  }
}
