import { tool } from "ai";
import { z } from "zod";
import connectDB from "@/lib/mongoDB";          // adjust path to your connectDB file
import Product from "@/models/product";    // adjust path

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const searchProducts = tool({
  description:
    "Search the CLOTHIX catalog. Use for questions about products, prices, sizes, colors, availability or recommendations.",
  inputSchema: z.object({
    query: z.string().max(100).describe("Keywords like 'black hoodie' or a category/brand"),
    size: z.string().max(10).optional(),
    maxPrice: z.number().positive().optional(),
    inStockOnly: z.boolean().default(true),
  }),
execute: async ({ query, size, maxPrice, inStockOnly }) => {
  await connectDB();

  const total = await Product.countDocuments({});
  console.log("DB CHECK:", { total, db: Product.db.name, collection: Product.collection.name });

  // simple singular form: "hoodies" -> "hoodie", "shirts" -> "shirt"
  const singular = (w: string) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
  const words = query.trim().split(/\s+/).slice(0, 5).map((w) => escapeRegex(singular(w)));

  const filter: Record<string, unknown> = {
    $and: words.map((w) => ({
      $or: ["name", "category", "brand", "description", "colors", "slug"].map((f) => ({
        [f]: { $regex: w, $options: "i" },
      })),
    })),
  };
  if (size) filter.sizes = { $regex: `^${escapeRegex(size)}$`, $options: "i" };
  if (inStockOnly) filter.stock = { $gt: 0 };
  if (maxPrice) {
    filter.$expr = { $lte: [{ $ifNull: ["$discountPrice", "$price"] }, maxPrice] };
  }

  const products = await Product.find(filter)
    .select("name slug category brand price discountPrice colors sizes stock")
    .limit(5)
    .lean();

  console.log("SEARCH:", { query, found: products.length, filter: JSON.stringify(filter) });
  // ...same return as before

    return products.map((p: any) => ({
      name: p.name,
      category: p.category,
      brand: p.brand,
      price: p.discountPrice ?? p.price,
      originalPrice: p.discountPrice ? p.price : undefined,
      colors: p.colors,
      sizes: p.sizes,
      inStock: p.stock > 0,
      link: `/products/${p.slug}`, // adjust to your real product URL
    }));
  },
});