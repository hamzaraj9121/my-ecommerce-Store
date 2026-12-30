import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoDB";
import Product, { PUBLIC_PRODUCT_FIELDS } from "@/models/product";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { validateRequestOrigin } from "@/lib/auth/origin";
import {
  InvalidProductImageAssetError,
  type ProductImageAsset,
} from "@/lib/cloudinaryImageValidation";
import {
  deleteCloudinaryProductImage,
  verifyProductImageAssets,
} from "@/lib/cloudinary";
import {
  cleanupProductImageAssets,
  getRemovedProductImageAssets,
} from "@/lib/productImages";
import Order from "@/models/order";
import { validateProductInput } from "@/lib/validation/product";

function getProductFilter(identifier: string) {
  return /^[a-f\d]{24}$/i.test(identifier)
    ? { $or: [{ slug: identifier }, { _id: identifier }] }
    : { slug: identifier };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    await connectDB();
    const product = await Product.findOne(getProductFilter(slug)).select(
      PUBLIC_PRODUCT_FIELDS
    );

    if (!product) {
      return NextResponse.json(
        {
          message: "Product not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error(
      "GET /api/products/[slug] error:",
      error
    );

    return NextResponse.json(
      {
        message: "Failed to fetch product",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await requireAdmin(request);
    validateRequestOrigin(request);

    const { slug } = await params;
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
    }

    await connectDB();
    const existingProduct = await Product.findOne(getProductFilter(slug))
      .select("price discountPrice images imageAssets")
      .exec();
    if (!existingProduct) {
      return NextResponse.json({ message: "Product not found." }, { status: 404 });
    }

    const validation = validateProductInput(body, {
      partial: true,
      current: {
        price: existingProduct.price,
        discountPrice: existingProduct.discountPrice,
      },
    });
    if (!validation.data || validation.message) {
      return NextResponse.json(
        { message: validation.message || "Invalid product data." },
        { status: 400 }
      );
    }

    const updatedData = { ...validation.data };
    const currentAssets = (existingProduct.imageAssets ?? []) as ProductImageAsset[];
    const changesImages =
      Object.prototype.hasOwnProperty.call(validation.data, "images") ||
      Object.prototype.hasOwnProperty.call(validation.data, "imageAssets");
    let removedAssets: ProductImageAsset[] = [];

    if (changesImages) {
      const nextImages = validation.data.images ?? existingProduct.images;
      const nextAssets =
        validation.data.imageAssets ??
        currentAssets.filter((asset) => nextImages.includes(asset.url));
      updatedData.images = nextImages;
      updatedData.imageAssets = nextAssets;
      await verifyProductImageAssets(nextAssets, nextImages);
      removedAssets = getRemovedProductImageAssets(currentAssets, nextAssets);
    }

    const product = await Product.findOneAndUpdate(
      getProductFilter(slug),
      updatedData,
      { new: true, runValidators: true }
    );

    if (!product) {
      return NextResponse.json({ message: "Product not found" }, { status: 404 });
    }

    const cleanupPending = await deleteUnreferencedProductImageAssets(
      removedAssets
    );
    return NextResponse.json(product, {
      headers: cleanupPending
        ? { "X-Image-Cleanup-Warning": "true" }
        : undefined,
    });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    if (error instanceof InvalidProductImageAssetError) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }

    console.error("PATCH /api/products/[slug] error:", error);
    return NextResponse.json(
      { message: "Failed to update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await requireAdmin(_request);
    validateRequestOrigin(_request);

    const { slug } = await params;
    await connectDB();
    const product = await Product.findOneAndDelete(getProductFilter(slug))
      .select("imageAssets")
      .exec();

    if (!product) {
      return NextResponse.json({ message: "Product not found" }, { status: 404 });
    }

    const cleanupPending = await deleteUnreferencedProductImageAssets(
      (product.imageAssets ?? []) as ProductImageAsset[]
    );
    return NextResponse.json(
      { message: "Product deleted" },
      {
        headers: cleanupPending
          ? { "X-Image-Cleanup-Warning": "true" }
          : undefined,
      }
    );
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    console.error("DELETE /api/products/[slug] error:", error);
    return NextResponse.json(
      { message: "Failed to delete product." },
      { status: 500 }
    );
  }
}

async function deleteUnreferencedProductImageAssets(
  assets: ProductImageAsset[]
): Promise<boolean> {
  const result = await cleanupProductImageAssets(
    assets,
    async (url) => {
      const [orderReference, productReference] = await Promise.all([
        Order.exists({ "items.image": url }).exec(),
        Product.exists({
          $or: [
            { images: url },
            { imageAssets: { $elemMatch: { url } } },
          ],
        }).exec(),
      ]);
      return orderReference !== null || productReference !== null;
    },
    deleteCloudinaryProductImage
  );
  for (const failure of result.failures) {
    console.error(
      `Cloudinary cleanup failed for product image ${failure.publicId}:`,
      failure.error
    );
  }

  return result.failures.length > 0;
}