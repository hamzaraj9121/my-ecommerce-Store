import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoDB";
import Ad from "@/models/ad";
import Product from "@/models/product";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import {
  validateRequestOrigin,
  validateRequestOriginForRead,
} from "@/lib/auth/origin";
import { verifyAdVideoAsset } from "@/lib/cloudinaryAds";
import { InvalidAdVideoAssetError } from "@/lib/validation/ad";
import {
  validateAdCreateInput,
  validateAdOrderInput,
} from "@/lib/validation/ad";

function adminJson(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    validateRequestOriginForRead(request);
    await connectDB();

    const ads = await Ad.find()
      .sort({ order: 1, _id: 1 })
      .populate("productId", "name slug images sizes colors stock price")
      .lean()
      .exec();

    return adminJson(
      ads.map((ad) => ({
        ...ad,
        _id: String(ad._id),
        productId:
          ad.productId && typeof ad.productId === "object" && "_id" in ad.productId
            ? {
                ...ad.productId,
                _id: String(ad.productId._id),
              }
            : null,
      }))
    );
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    console.error("GET /api/admin/ads error:", error);
    return adminJson({ message: "Failed to load ads." }, 500);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    validateRequestOrigin(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return adminJson({ message: "Invalid request body." }, 400);
    }

    const validation = validateAdCreateInput(body);
    if (!validation.data || validation.message) {
      return adminJson(
        { message: validation.message || "Invalid ad data." },
        400
      );
    }

    await connectDB();
    if (!(await Product.exists({ _id: validation.data.productId }))) {
      return adminJson({ message: "The selected product was not found." }, 400);
    }

    const asset = await verifyAdVideoAsset({
      url: validation.data.videoUrl,
      publicId: validation.data.videoPublicId,
    });
    const highestOrder = await Ad.findOne()
      .sort({ order: -1 })
      .select("order")
      .lean();
    const ad = await Ad.create({
      ...validation.data,
      videoUrl: asset.url,
      videoPublicId: asset.publicId,
      posterUrl: asset.posterUrl,
      order: highestOrder ? highestOrder.order + 1 : 0,
    });

    return adminJson(
      { ...ad.toObject(), _id: String(ad._id), productId: String(ad.productId) },
      201
    );
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    if (error instanceof InvalidAdVideoAssetError) {
      return adminJson({ message: error.message }, 400);
    }
    console.error("POST /api/admin/ads error:", error);
    return adminJson({ message: "Failed to create ad." }, 500);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin(request);
    validateRequestOrigin(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return adminJson({ message: "Invalid request body." }, 400);
    }

    const validation = validateAdOrderInput(body);
    if (!validation.data || validation.message) {
      return adminJson(
        { message: validation.message || "Invalid ad order." },
        400
      );
    }

    await connectDB();
    const existingIds = (
      await Ad.find().select("_id").lean().exec()
    ).map((ad) => String(ad._id));
    const orderedIds = validation.data;
    if (
      existingIds.length !== orderedIds.length ||
      existingIds.some((id) => !orderedIds.includes(id))
    ) {
      return adminJson(
        { message: "Ads changed while the order was being updated." },
        409
      );
    }

    if (orderedIds.length > 0) {
      await Ad.bulkWrite(
        orderedIds.map((id, order) => ({
          updateOne: {
            filter: { _id: id },
            update: { $set: { order } },
          },
        }))
      );
    }

    return adminJson({ success: true });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    console.error("PATCH /api/admin/ads error:", error);
    return adminJson({ message: "Failed to reorder ads." }, 500);
  }
}

