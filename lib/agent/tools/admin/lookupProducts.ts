import { tool } from "ai";
import { z } from "zod";
import connectDB from "@/lib/mongoDB";
import Product from "@/models/product";

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const lookupProducts = tool({
  description:
    "Read-only product lookup by name or exact slug. Includes the exact current stock count for admin inventory checks.",
  inputSchema: z.object({
    query: z.string().trim().min(1).max(100),
    limit: z.number().int().min(1).max(10).default(5),
  }),
  execute: async ({ query, limit }) => {
    await connectDB();
    const products = await Product.find({
      $or: [
        { slug: query.toLowerCase() },
        { name: { $regex: escapeRegex(query), $options: "i" } },
      ],
    })
      .select("_id name slug category brand price discountPrice colors sizes stock")
      .sort({ name: 1 })
      .limit(limit)
      .maxTimeMS(10_000)
      .lean();

    return {
      found: products.length,
      rules: `Rules: slug matches are exact; name matches are case-insensitive; capped at ${limit} products.`,
      products: products.map((product) => ({
        id: String(product._id),
        name: product.name,
        slug: product.slug,
        category: product.category,
        brand: product.brand,
        price: product.price,
        discountPrice: product.discountPrice,
        colors: product.colors,
        sizes: product.sizes,
        stock: product.stock,
      })),
    };
  },
});
