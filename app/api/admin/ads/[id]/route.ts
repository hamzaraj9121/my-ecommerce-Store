import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoDB";
import Ad from "@/models/ad";
import Product from "@/models/product";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { validateRequestOrigin } from "@/lib/auth/origin";
import {
  deleteCloudinaryAdVideo,
  verifyAdVideoAsset,
} from "@/lib/cloudinaryAds";
import {
  InvalidAdVideoAssetError,
  validateAdUpdateInput,
} from "@/lib/validation/ad";

function adminJson(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

function isValidId(id: string): boolean {
  return /^[a-f\d]{24}$/i.test(id);
}

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/ads/[id]">
) {
  try {
    await requireAdmin(request);
    validateRequestOrigin(request);
    const { id } = await context.params;
    if (!isValidId(id)) {
      return adminJson({ message: "Ad was not found." }, 404);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return adminJson({ message: "Invalid request body." }, 400);
    }

    const validation = validateAdUpdateInput(body);
    if (!validation.data || validation.message) {
      return adminJson(
        { message: validation.message || "Invalid ad data." },
        400
      );
    }

    await connectDB();
    const currentAd = await Ad.findById(id);
    if (!currentAd) {
      return adminJson({ message: "Ad was not found." }, 404);
    }

    const update: Record<string, unknown> = { ...validation.data };
    if (validation.data.productId) {
      if (!(await Product.exists({ _id: validation.data.productId }))) {
        return adminJson({ message: "The selected product was not found." }, 400);
      }
    }
    if (validation.data.videoUrl && validation.data.videoPublicId) {
      const asset = await verifyAdVideoAsset({
        url: validation.data.videoUrl,
        publicId: validation.data.videoPublicId,
      });
      update.videoUrl = asset.url;
      update.videoPublicId = asset.publicId;
      update.posterUrl = asset.posterUrl;
    }

    const oldPublicId = currentAd.videoPublicId;
    const updatedAd = await Ad.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    });
    if (!updatedAd) {
      return adminJson({ message: "Ad was not found." }, 404);
    }

    if (
      validation.data.videoPublicId &&
      validation.data.videoPublicId !== oldPublicId
    ) {
      try {
        await deleteCloudinaryAdVideo(oldPublicId);
      } catch (cleanupError) {
        console.error(
          "PATCH /api/admin/ads/[id] video cleanup error:",
          cleanupError
        );
        return adminJson(
          { message: "Ad was updated, but its previous video cleanup failed." },
          500
        );
      }
    }

    return adminJson({
      ...updatedAd.toObject(),
      _id: String(updatedAd._id),
      productId: String(updatedAd.productId),
    });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    if (error instanceof InvalidAdVideoAssetError) {
      return adminJson({ message: error.message }, 400);
    }
    console.error("PATCH /api/admin/ads/[id] error:", error);
    return adminJson({ message: "Failed to update ad." }, 500);
  }
}

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/ads/[id]">
) {
  try {
    await requireAdmin(request);
    validateRequestOrigin(request);
    const { id } = await context.params;
    if (!isValidId(id)) {
      return adminJson({ message: "Ad was not found." }, 404);
    }

    await connectDB();
    const deletedAd = await Ad.findByIdAndDelete(id);
    if (!deletedAd) {
      return adminJson({ message: "Ad was not found." }, 404);
    }

    try {
      await deleteCloudinaryAdVideo(deletedAd.videoPublicId);
    } catch (cleanupError) {
      console.error(
        "DELETE /api/admin/ads/[id] video cleanup error:",
        cleanupError
      );
      return adminJson(
        { message: "Ad was deleted, but its video cleanup failed." },
        500
      );
    }
    return adminJson({ success: true });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    console.error("DELETE /api/admin/ads/[id] error:", error);
    return adminJson({ message: "Ad was deleted, but its video cleanup failed." }, 500);
  }
}
