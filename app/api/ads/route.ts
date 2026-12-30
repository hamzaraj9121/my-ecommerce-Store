import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoDB";
import Ad from "@/models/ad";
import { getOptimizedAdVideoUrl } from "@/lib/cloudinaryAds";

export async function GET() {
  try {
    await connectDB();
    const ads = await Ad.find({ isActive: true })
      .sort({ order: 1, _id: 1 })
      .populate(
        "productId",
        "name slug images sizes colors stock price discountPrice"
      )
      .lean()
      .exec();

    return NextResponse.json(
      ads.flatMap((ad) => {
        const product = ad.productId;
        if (!product || typeof product !== "object" || !("_id" in product)) {
          return [];
        }

        return [
          {
            id: String(ad._id),
            title: ad.title,
            videoUrl: getOptimizedAdVideoUrl(ad.videoUrl),
            posterUrl: ad.posterUrl,
            order: ad.order,
            product: {
              id: String(product._id),
              name: product.name,
              slug: product.slug,
              image: product.images?.[0] ?? "",
              sizes: product.sizes ?? [],
              colors: product.colors ?? [],
              stock: product.stock ?? 0,
              price: product.discountPrice ?? product.price,
            },
          },
        ];
      }),
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET /api/ads error:", error);
    return NextResponse.json(
      { message: "Failed to load ads." },
      { status: 500 }
    );
  }
}
