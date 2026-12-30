import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { validateRequestOrigin } from "@/lib/auth/origin";
import { verifyAdVideoAsset } from "@/lib/cloudinaryAds";
import {
  InvalidAdVideoAssetError,
  type AdVideoAsset,
} from "@/lib/validation/ad";

export const runtime = "nodejs";

function isVideoAsset(value: unknown): value is AdVideoAsset {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "url" in value &&
    typeof value.url === "string" &&
    "publicId" in value &&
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
    if (!isVideoAsset(body)) {
      return NextResponse.json(
        { message: "An uploaded video asset is required." },
        { status: 400 }
      );
    }

    const asset = await verifyAdVideoAsset(body);
    return NextResponse.json(asset, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    if (error instanceof InvalidAdVideoAssetError) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }
    console.error("POST /api/admin/ads/verify-upload error:", error);
    return NextResponse.json(
      { message: "Failed to verify the Cloudinary upload." },
      { status: 500 }
    );
  }
}
