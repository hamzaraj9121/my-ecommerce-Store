import { NextResponse } from "next/server";
import connectDB from "@/lib/mongoDB";
import Product, { PUBLIC_PRODUCT_FIELDS } from "@/models/product";
import { requireAdmin } from "@/lib/auth/authorization";
import { getAdminRequestErrorResponse } from "@/lib/auth/apiResponses";
import { validateRequestOrigin } from "@/lib/auth/origin";
import { validateProductInput } from "@/lib/validation/product";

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
        .select(PUBLIC_PRODUCT_FIELDS)
        .sort(sort)
        .limit(8);
    } else if (section === "trending") {
      products = await Product.find({ isTrending: true })
        .select(PUBLIC_PRODUCT_FIELDS)
        .sort(sort)
        .limit(8);
    } else if (section === "gift-set") {
      products = await Product.find({ category: /^Gift Set$/i })
        .select(PUBLIC_PRODUCT_FIELDS)
        .sort(sort)
        .limit(8);
    } else if (section === null) {
      products = await Product.find().select(PUBLIC_PRODUCT_FIELDS).sort(sort);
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
    await requireAdmin(request);
    validateRequestOrigin(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
    }

    const validation = validateProductInput(body);
    if (!validation.data || validation.message) {
      return NextResponse.json(
        { message: validation.message || "Invalid product data." },
        { status: 400 }
      );
    }

    const { data } = validation;
    if (!data.name || !data.description || data.price === undefined) {
      return NextResponse.json(
        { message: "Name, description, and price are required." },
        { status: 400 }
      );
    }

    await connectDB();

    // Create base slug
    const baseSlug = createSlug(data.name);

    // Check if slug already exists
    let slug = baseSlug;
    let counter = 2;

    while (await Product.exists({ slug })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const newProduct = await Product.create({
      name: data.name,
      slug,
      description: data.description,
      category: data.category || "General",
      brand: data.brand || "",
      colors: data.colors || [],
      price: data.price,
      discountPrice: data.discountPrice ?? null,
      stock: data.stock ?? 0,
      isTrending: data.isTrending === true,
      images: data.images?.length ? data.images : ["/products/shawl.jpg"],
    });

    return NextResponse.json(newProduct, {
      status: 201,
    });
  } catch (error) {
    const authResponse = getAdminRequestErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }

    console.error("POST /api/products error:", error);

    return NextResponse.json(
      { message: "Failed to create product." },
      { status: 500 }
    );
  }
}