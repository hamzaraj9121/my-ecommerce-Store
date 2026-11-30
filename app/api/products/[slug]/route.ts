import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoDB";
import Product from "@/models/product";

const editableFields = [
  "name",
  "category",
  "brand",
  "colors",
  "description",
  "price",
  "discountPrice",
  "stock",
  "isTrending",
  "images",
] as const;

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
    const product = await Product.findOne(getProductFilter(slug));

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
    const { slug } = await params;
    const body = await request.json();
    const updates = Object.fromEntries(
      editableFields
        .filter((field) => body[field] !== undefined)
        .map((field) => [field, body[field]])
    );

    if (updates.name !== undefined && !String(updates.name).trim()) {
      return NextResponse.json({ message: "Product name is required." }, { status: 400 });
    }

    if (updates.price !== undefined && Number(updates.price) <= 0) {
      return NextResponse.json({ message: "Price must be greater than zero." }, { status: 400 });
    }
    if (updates.isTrending !== undefined && typeof updates.isTrending !== "boolean") {
      return NextResponse.json({ message: "isTrending must be a boolean." }, { status: 400 });
    }

    if (updates.name !== undefined) updates.name = String(updates.name).trim();
    if (updates.price !== undefined) updates.price = Number(updates.price);
    if (updates.discountPrice !== undefined) {
      updates.discountPrice =
        updates.discountPrice === null || updates.discountPrice === ""
          ? null
          : Number(updates.discountPrice);
    }
    if (updates.stock !== undefined) updates.stock = Number(updates.stock) || 0;
    if (updates.colors !== undefined && !Array.isArray(updates.colors)) {
      updates.colors = updates.colors ? [String(updates.colors)] : [];
    }

    await connectDB();
    const product = await Product.findOneAndUpdate(
      getProductFilter(slug),
      updates,
      { new: true, runValidators: true }
    );

    if (!product) {
      return NextResponse.json({ message: "Product not found" }, { status: 404 });
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("PATCH /api/products/[slug] error:", error);
    return NextResponse.json(
      { message: "Failed to update product", error: String(error) },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    await connectDB();
    const product = await Product.findOneAndDelete(getProductFilter(slug));

    if (!product) {
      return NextResponse.json({ message: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Product deleted" });
  } catch (error) {
    console.error("DELETE /api/products/[slug] error:", error);
    return NextResponse.json(
      { message: "Failed to delete product" },
      { status: 500 }
    );
  }
}