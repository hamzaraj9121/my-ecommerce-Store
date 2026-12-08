import { Types } from "mongoose";
import connectDB from "@/lib/mongoDB";
import Product, { PUBLIC_PRODUCT_FIELDS } from "@/models/product";

export const PRODUCT_PAGE_SIZE = 12;

export type ProductSort = "newest" | "price-low" | "price-high" | "popularity";

export interface ProductCatalogFilters {
  q: string;
  category: string;
  minPrice?: number;
  maxPrice?: number;
  size: string;
  availability: "all" | "in-stock";
  sort: ProductSort;
}

interface ProductCatalogCursor {
  id: string;
  createdAt?: string;
  price?: number;
  isTrending?: boolean;
}

function isProductSort(value: string | null): value is ProductSort {
  return (
    value === "newest" ||
    value === "price-low" ||
    value === "price-high" ||
    value === "popularity"
  );
}

function parsePrice(value: string | null): number | undefined {
  if (value === null || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function getProductCatalogFilters(
  params: URLSearchParams
): ProductCatalogFilters {
  const minPrice = parsePrice(params.get("minPrice"));
  const maxPrice = parsePrice(params.get("maxPrice"));
  const sort = params.get("sort");

  return {
    q: (params.get("q") ?? "").trim().slice(0, 60),
    category: (params.get("category") ?? "").trim().slice(0, 100),
    minPrice,
    maxPrice,
    size: (params.get("size") ?? "").trim().slice(0, 50),
    availability: params.get("availability") === "in-stock" ? "in-stock" : "all",
    sort: isProductSort(sort) ? sort : "newest",
  };
}

function decodeCursor(value: string): ProductCatalogCursor | null {
  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8")
    );
    if (typeof parsed !== "object" || parsed === null) return null;

    const cursor = parsed as Record<string, unknown>;
    if (typeof cursor.id !== "string" || !/^[a-f\d]{24}$/i.test(cursor.id)) {
      return null;
    }

    const result: ProductCatalogCursor = { id: cursor.id };
    if (typeof cursor.createdAt === "string") {
      const date = new Date(cursor.createdAt);
      if (Number.isNaN(date.getTime())) return null;
      result.createdAt = date.toISOString();
    }
    if (typeof cursor.price === "number" && Number.isFinite(cursor.price)) {
      result.price = cursor.price;
    }
    if (typeof cursor.isTrending === "boolean") {
      result.isTrending = cursor.isTrending;
    }

    return result;
  } catch {
    return null;
  }
}

export function isValidProductCatalogCursor(
  value: string,
  sort: ProductSort
): boolean {
  const cursor = decodeCursor(value);
  if (!cursor) return false;
  if (sort === "newest") return Boolean(cursor.createdAt);
  if (sort === "price-low" || sort === "price-high") {
    return typeof cursor.price === "number";
  }
  return typeof cursor.isTrending === "boolean";
}

function encodeCursor(
  product: {
    _id: Types.ObjectId;
    createdAt?: Date;
    price: number;
    isTrending?: boolean;
  },
  sort: ProductSort
): string {
  const cursor: ProductCatalogCursor = { id: product._id.toString() };
  if (sort === "newest") {
    cursor.createdAt = product.createdAt?.toISOString();
  } else if (sort === "price-low" || sort === "price-high") {
    cursor.price = product.price;
  } else {
    cursor.isTrending = product.isTrending === true;
  }
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

export async function getProductCatalogPage(
  filters: ProductCatalogFilters,
  cursorValue?: string,
  includeFacets = false
) {
  await connectDB();

  const filter: Record<string, unknown> = {};
  if (filters.q) {
    const safeQuery = filters.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.name = { $regex: safeQuery, $options: "i" };
  }
  if (filters.category) filter.category = filters.category;
  if (filters.size) filter.sizes = filters.size;
  if (filters.availability === "in-stock") filter.stock = { $gt: 0 };

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const price: Record<string, number> = {};
    if (filters.minPrice !== undefined) price.$gte = filters.minPrice;
    if (filters.maxPrice !== undefined) price.$lte = filters.maxPrice;
    filter.price = price;
  }

  const pageFilter: Record<string, unknown> = { ...filter };

  if (cursorValue) {
    const cursor = decodeCursor(cursorValue);
    if (!cursor || !isValidProductCatalogCursor(cursorValue, filters.sort)) {
      throw new Error("Invalid product catalog cursor.");
    }

    const id = new Types.ObjectId(cursor.id);
    if (filters.sort === "newest") {
      const createdAt = new Date(cursor.createdAt!);
      pageFilter.$or = [
        { createdAt: { $lt: createdAt } },
        { createdAt, _id: { $lt: id } },
      ];
    } else if (filters.sort === "price-low") {
      pageFilter.$or = [
        { price: { $gt: cursor.price } },
        { price: cursor.price, _id: { $gt: id } },
      ];
    } else if (filters.sort === "price-high") {
      pageFilter.$or = [
        { price: { $lt: cursor.price } },
        { price: cursor.price, _id: { $lt: id } },
      ];
    } else {
      pageFilter.$or = [
        { isTrending: { $lt: cursor.isTrending } },
        { isTrending: cursor.isTrending, _id: { $lt: id } },
      ];
    }
  }

  const sort: Record<string, 1 | -1> =
    filters.sort === "price-low"
      ? { price: 1 as const, _id: 1 as const }
      : filters.sort === "price-high"
        ? { price: -1 as const, _id: -1 as const }
        : filters.sort === "popularity"
          ? { isTrending: -1 as const, _id: -1 as const }
          : { createdAt: -1 as const, _id: -1 as const };

  const [documents, total, categories, sizes] = await Promise.all([
    Product.find(pageFilter)
      .select(PUBLIC_PRODUCT_FIELDS)
      .sort(sort)
      .limit(PRODUCT_PAGE_SIZE + 1)
      .lean(),
    Product.countDocuments(filter),
    includeFacets ? Product.distinct("category") : Promise.resolve([]),
    includeFacets ? Product.distinct("sizes") : Promise.resolve([]),
  ]);

  const hasMore = documents.length > PRODUCT_PAGE_SIZE;
  const products = documents.slice(0, PRODUCT_PAGE_SIZE);
  const lastProduct = products[products.length - 1];

  return {
    products: JSON.parse(JSON.stringify(products)),
    total,
    hasMore,
    nextCursor:
      hasMore && lastProduct
        ? encodeCursor(lastProduct, filters.sort)
        : null,
    categories: categories
      .filter((category): category is string => typeof category === "string")
      .sort((a, b) => a.localeCompare(b)),
    sizes: sizes
      .filter((size): size is string => typeof size === "string")
      .sort((a, b) => a.localeCompare(b)),
  };
}
