import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoDB";
import Product, { PUBLIC_PRODUCT_FIELDS } from "@/models/product";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { validateRequestOrigin } from "@/lib/auth/origin";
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
      .select("price discountPrice")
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

    const product = await Product.findOneAndUpdate(
      getProductFilter(slug),
      validation.data,
      { new: true, runValidators: true }
    );

    if (!product) {
      return NextResponse.json({ message: "Product not found" }, { status: 404 });
    }

    return NextResponse.json(product);
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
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
    const product = await Product.findOneAndDelete(getProductFilter(slug));

    if (!product) {
      return NextResponse.json({ message: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Product deleted" });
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