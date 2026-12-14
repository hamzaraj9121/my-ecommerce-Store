import { tool } from "ai";
import { z } from "zod";
import connectDB from "@/lib/mongoDB";
import Product, { PUBLIC_PRODUCT_FIELDS } from "@/models/product";

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const searchProducts = tool({
  description:
    "Search the CLOTHIX catalog. Use for questions about products, prices, sizes, colors, availability or recommendations.",
  inputSchema: z.object({
    query: z.string().trim().min(1).max(100).describe("Keywords like 'black hoodie' or a category/brand"),
    size: z.string().max(10).optional(),
    maxPrice: z.number().positive().optional(),
    inStockOnly: z.boolean().default(true),
  }),
execute: async ({ query, size, maxPrice, inStockOnly }) => {
  await connectDB();

  // lowercase + collapse repeated letters so "hoodie" ~ "hodie", "meduim" ~ "meduim"
  const norm = (s: string) => s.toLowerCase().replace(/(.)\1+/g, "$1");
  const stem = (w: string) => norm(w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);

  const STOP = new Set([
    "a", "the", "for", "me", "show", "get", "give", "find", "product", "products",
    "item", "items", "any", "some", "do", "you", "have", "want", "need", "please",
  ]);

  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
    .slice(0, 5)
    .map(stem)
    .filter((w) => w.length >= 2);

  if (words.length === 0) return { found: 0, products: [] };

  // database applies only the hard filters
  const filter: Record<string, unknown> = {};
  if (size) filter.sizes = { $regex: `^${escapeRegex(size)}$`, $options: "i" };
  if (inStockOnly) filter.stock = { $gt: 0 };
  if (maxPrice) {
    filter.$expr = { $lte: [{ $ifNull: ["$discountPrice", "$price"] }, maxPrice] };
  }

  const all = await Product.find(filter)
    .select("name slug category brand description colors sizes price discountPrice stock")
    .limit(500)
    .maxTimeMS(10_000)
    .lean();

  // field weights: a match in the name matters most
  const WEIGHTS: [string, number][] = [
    ["name", 5], ["category", 3], ["slug", 3], ["brand", 2], ["colors", 2], ["description", 1],
  ];

  const scored = (all as any[]).map((p) => {
    const text: Record<string, string> = {
      name: norm(p.name ?? ""),
      category: norm(p.category ?? ""),
      slug: norm(p.slug ?? ""),
      brand: norm(p.brand ?? ""),
      colors: norm((p.colors ?? []).join(" ")),
      description: norm(p.description ?? ""),
    };
    let score = 0;
    let matchedWords = 0;
    let strongMatch = false; // matched outside the description
    for (const w of words) {
      let wordHit = false;
      for (const [field, weight] of WEIGHTS) {
        if (text[field].includes(w)) {
          score += weight;
          wordHit = true;
          if (field !== "description") strongMatch = true;
        }
      }
      if (wordHit) matchedWords++;
    }
    return { p, score, matchedWords, strongMatch, all: matchedWords === words.length };
  });

  const relevant = scored.filter((s) => s.strongMatch);
  const exact = relevant.filter((s) => s.all);
  const pool = (exact.length > 0 ? exact : relevant)
    .sort((a, b) => b.matchedWords - a.matchedWords || b.score - a.score)
    .slice(0, exact.length > 0 ? 5 : 3);

  return {
    found: pool.length,
    products: pool.map(({ p, all: matchedAllWords }) => ({
      id: String(p._id),
      name: p.name,
      slug: p.slug,
      url: `/products/${p.slug}`,
      category: p.category,
      brand: p.brand,
      price: p.price,
      discountPrice: p.discountPrice,
      effectivePrice:
        p.discountPrice != null && p.discountPrice < p.price ? p.discountPrice : p.price,
      colors: p.colors,
      sizes: p.sizes,
      inStock: p.stock > 0,
      lowStock: p.stock > 0 && p.stock <= 5,
      matchedAllWords,
    })),
  };
},
});