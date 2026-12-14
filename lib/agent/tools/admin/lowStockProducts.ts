import { tool } from "ai";
import { z } from "zod";
import connectDB from "@/lib/mongoDB";
import Product from "@/models/product";

export const lowStockProducts = tool({
  description:
    "Read-only inventory report for products at or below an adjustable stock threshold, including out-of-stock products.",
  inputSchema: z.object({
    threshold: z.number().int().min(0).max(10_000).default(5),
    limit: z.number().int().min(1).max(100).default(50),
  }),
  execute: async ({ threshold, limit }) => {
    await connectDB();
    const products = await Product.find({ stock: { $lte: threshold } })
      .select("_id name slug category stock")
      .sort({ stock: 1, name: 1 })
      .limit(limit)
      .maxTimeMS(10_000)
      .lean();

    return {
      found: products.length,
      threshold,
      rules: `Rules: out of stock means stock <= 0; low stock means stock > 0 and <= ${threshold}; capped at ${limit} products.`,
      products: products.map((product) => ({
        id: String(product._id),
        name: product.name,
        slug: product.slug,
        category: product.category,
        stock: product.stock,
        inventoryStatus: product.stock <= 0 ? "out-of-stock" : "low-stock",
      })),
    };
  },
});
