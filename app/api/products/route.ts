import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoDB";
import Product from "@/models/product";

function createSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function GET(request: Request) {
  try {
    await connectDB();

    const section = new URL(request.url).searchParams.get("section");
    const sort = { createdAt: -1 as const };
    let products;

    if (section === "new-arrivals") {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      products = await Product.find({ createdAt: { $gte: thirtyDaysAgo } })
        .sort(sort)
        .limit(8);
    } else if (section === "trending") {
      products = await Product.find({ isTrending: true })
        .sort(sort)
        .limit(8);
    } else if (section === "gift-set") {
      products = await Product.find({ category: /^Gift Set$/i })
        .sort(sort)
        .limit(8);
    } else if (section === null) {
      products = await Product.find().sort(sort);
    } else {
      return NextResponse.json(
        { message: "Invalid product section." },
        { status: 400 }
      );
    }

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
      isTrending,
      images,
    } = body;

    // Required fields
    if (!name || !description || price === undefined || price === null) {
      return NextResponse.json(
        {
          message: "Name, description and price are required.",
        },
        { status: 400 }
      );
    }

    if (isTrending !== undefined && typeof isTrending !== "boolean") {
      return NextResponse.json(
        { message: "isTrending must be a boolean." },
        { status: 400 }
      );
    }

    await connectDB();

    // Create base slug
    const baseSlug = createSlug(name);

    // Check if slug already exists
    let slug = baseSlug;
    let counter = 2;

    while (await Product.exists({ slug })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const newProduct = await Product.create({
      name: name.trim(),
      slug,

      description: description.trim(),

      category: category || "General",
      brand: brand || "",

      colors: Array.isArray(colors)
        ? colors
        : colors
        ? [colors]
        : [],

      price: Number(price),

      discountPrice:
        discountPrice !== undefined &&
        discountPrice !== null &&
        discountPrice !== ""
          ? Number(discountPrice)
          : null,

      stock: Number(stock) || 0,
      isTrending: isTrending === true,

      images:
        Array.isArray(images) && images.length > 0
          ? images
          : ["/placeholder.jpg"],

    });

    return NextResponse.json(newProduct, {
      status: 201,
    });
  } catch (error) {
    console.error("POST /api/products error:", error);

    return NextResponse.json(
      {
        message: "Failed to create product",
        error: String(error),
      },
      { status: 500 }
    );
  }
}