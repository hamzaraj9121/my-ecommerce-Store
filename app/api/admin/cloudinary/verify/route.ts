import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { validateRequestOrigin } from "@/lib/auth/origin";
import { verifyProductImageAsset } from "@/lib/cloudinary";
import { InvalidProductImageAssetError } from "@/lib/cloudinaryImageValidation";

export const runtime = "nodejs";

function isImageAsset(value: unknown): value is { url: string; publicId: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "url" in value &&
    "publicId" in value &&
    typeof value.url === "string" &&
    typeof value.publicId === "string"
  );
}

export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    validateRequestOrigin(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    if (!isImageAsset(body)) {
      return NextResponse.json(
        { message: "An uploaded image asset is required." },
        { status: 400 }
      );
    }

    const asset = { url: body.url, publicId: body.publicId };
    await verifyProductImageAsset(asset);
    return NextResponse.json(asset, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    if (error instanceof InvalidProductImageAssetError) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }

    console.error("POST /api/admin/cloudinary/verify error:", error);
    return NextResponse.json(
      { message: "Failed to verify the Cloudinary upload." },
      { status: 500 }
    );
  }
}
