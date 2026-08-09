import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoDB";
import Product from "@/models/product";

export async function GET() {
  try {
    await connectDB();
    const products = await Product.find().sort({ createdAt: -1 });
    return NextResponse.json(products);
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { message: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      category,
      brand,
      colors,
      description,
      price,
      discountPrice,
      stock,
      images,
      sizes,
      fabric,
      isFeatured,
      isBestSeller,
      isTrending,
    } = body;

    if (!name || price === undefined || price === null) {
      return NextResponse.json(
        { message: "Product name and price are required." },
        { status: 400 }
      );
    }

    // Generate unique slug
    const baseSlug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-");
    const uniqueSuffix = Date.now().toString(36);
    const slug = `${baseSlug}-${uniqueSuffix}`;

    await connectDB();

    const newProduct = await Product.create({
      name,
      slug,
      description: description || "",
      category: category || "General",
      brand: brand || "",
      colors: Array.isArray(colors) ? colors : colors ? [colors] : [],
      price: Number(price),
      discountPrice: discountPrice ? Number(discountPrice) : null,
      stock: Number(stock) || 0,
      images: Array.isArray(images) && images.length > 0 ? images : ["/placeholder.jpg"],
      sizes: Array.isArray(sizes) ? sizes : [],
      fabric: fabric || "",
      isFeatured: Boolean(isFeatured),
      isBestSeller: Boolean(isBestSeller),
      isTrending: Boolean(isTrending),
    });

    return NextResponse.json(newProduct, { status: 201 });
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { message: "Failed to create product", error: String(error) },
      { status: 500 }
    );
  }
}
