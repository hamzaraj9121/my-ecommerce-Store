"use client";

import Image from "next/image";
import Link from "next/link";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { SlidersHorizontal } from "lucide-react";
import ProductCard, { type ProductCardProduct } from "@/components/ProductCard";
import type {
  ProductCatalogFilters,
  ProductSort,
} from "@/lib/productCatalog";

interface CollectionProductListingProps {
  initialProducts: ProductCardProduct[];
  initialTotal: number;
  initialCursor: string | null;
  initialHasMore: boolean;
  categories: string[];
  sizes: string[];
  initialFilters: ProductCatalogFilters;
}

interface FilterFormValues
  extends Omit<ProductCatalogFilters, "minPrice" | "maxPrice"> {
  minPrice: string;
  maxPrice: string;
}

interface CatalogResponse {
  products: ProductCardProduct[];
  total: number;
  hasMore: boolean;
  nextCursor: string | null;
}

function toFilterFormValues(filters: ProductCatalogFilters): FilterFormValues {
  return {
    ...filters,
    minPrice: filters.minPrice === undefined ? "" : String(filters.minPrice),
    maxPrice: filters.maxPrice === undefined ? "" : String(filters.maxPrice),
  };
}

function isCatalogResponse(value: unknown): value is CatalogResponse {
  if (typeof value !== "object" || value === null) return false;
  const response = value as Record<string, unknown>;
  return (
    Array.isArray(response.products) &&
    typeof response.total === "number" &&
    typeof response.hasMore === "boolean" &&
    (typeof response.nextCursor === "string" || response.nextCursor === null) &&
    response.products.every((product) => {
      if (typeof product !== "object" || product === null) return false;
      const item = product as Record<string, unknown>;
      return (
        typeof item._id === "string" &&
        typeof item.slug === "string" &&
        typeof item.name === "string" &&
        typeof item.description === "string" &&
        typeof item.price === "number" &&
        Array.isArray(item.images)
      );
    })
  );
}

function buildCatalogUrl(
  filters: ProductCatalogFilters,
  cursor?: string
): string {
  const params = new URLSearchParams({ catalog: "1", sort: filters.sort });
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.minPrice !== undefined) {
    params.set("minPrice", String(filters.minPrice));
  }
  if (filters.maxPrice !== undefined) {
    params.set("maxPrice", String(filters.maxPrice));
  }
  if (filters.size) params.set("size", filters.size);
  if (filters.availability !== "all") {
    params.set("availability", filters.availability);
  }
  if (cursor) params.set("cursor", cursor);
  return `/api/products?${params.toString()}`;
}

async function requestCatalogPage(
  filters: ProductCatalogFilters,
  cursor: string | undefined,
  signal: AbortSignal
): Promise<CatalogResponse> {
  const response = await fetch(buildCatalogUrl(filters, cursor), { signal });
  if (!response.ok) {
    throw new Error(`Could not load products (${response.status}).`);
  }

  const result: unknown = await response.json();
  if (!isCatalogResponse(result)) {
    throw new Error("The product service returned an invalid response.");
  }
  return result;
}

const fieldClassName =
  "mt-1 w-full rounded-sm border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-stone-700 focus:ring-1 focus:ring-stone-700";

export default function CollectionProductListing({
  initialProducts,
  initialTotal,
  initialCursor,
  initialHasMore,
  categories,
  sizes,
  initialFilters,
}: CollectionProductListingProps) {
  const [products, setProducts] = useState(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [cursor, setCursor] = useState(initialCursor);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [filters, setFilters] = useState(initialFilters);
  const [draftFilters, setDraftFilters] = useState(() =>
    toFilterFormValues(initialFilters)
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterMessage, setFilterMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [loadMoreError, setLoadMoreError] = useState("");
  const [retryRevision, setRetryRevision] = useState(0);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const firstRenderRef = useRef(true);
  const requestIdRef = useRef(0);
  const activeRequestRef = useRef<AbortController | null>(null);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }

    activeRequestRef.current?.abort();
    const controller = new AbortController();
    activeRequestRef.current = controller;
    const requestId = ++requestIdRef.current;

    setProducts([]);
    setCursor(null);
    setHasMore(false);
    setIsLoading(true);
    setIsLoadingMore(false);
    setError("");
    setLoadMoreError("");
    loadingMoreRef.current = false;

    void requestCatalogPage(filters, undefined, controller.signal)
      .then((result) => {
        if (requestId !== requestIdRef.current) return;
        setProducts(result.products);
        setTotal(result.total);
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        console.error("Could not load filtered collection products:", requestError);
        setError("We couldn't load these products. Please try again.");
      })
      .finally(() => {
        if (requestId === requestIdRef.current) setIsLoading(false);
      });

    return () => controller.abort();
  }, [filters, retryRevision]);

  const loadMore = useCallback(async () => {
    if (!hasMore || !cursor || loadingMoreRef.current) return;

    loadingMoreRef.current = true;
    const requestId = requestIdRef.current;
    const controller = new AbortController();
    activeRequestRef.current?.abort();
    activeRequestRef.current = controller;
    setIsLoadingMore(true);
    setLoadMoreError("");

    try {
      const result = await requestCatalogPage(
        filters,
        cursor,
        controller.signal
      );
      if (requestId !== requestIdRef.current) return;

      setProducts((current) => {
        const existingIds = new Set(current.map((product) => product._id));
        return [
          ...current,
          ...result.products.filter((product) => !existingIds.has(product._id)),
        ];
      });
      setTotal(result.total);
      setCursor(result.nextCursor);
      setHasMore(result.hasMore);
    } catch (requestError: unknown) {
      if (controller.signal.aborted) return;
      console.error("Could not load the next collection page:", requestError);
      setLoadMoreError("More products couldn't be loaded.");
    } finally {
      loadingMoreRef.current = false;
      if (requestId === requestIdRef.current) setIsLoadingMore(false);
    }
  }, [cursor, filters, hasMore]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoading || loadMoreError) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMore();
        }
      },
      { rootMargin: "500px 0px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isLoading, loadMore, loadMoreError]);

  const activeFilterCount = [
    filters.category,
    filters.size,
    filters.minPrice !== undefined || filters.maxPrice !== undefined,
    filters.availability !== "all",
    filters.q,
  ].filter(Boolean).length;

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const minPrice =
      draftFilters.minPrice.trim() === ""
        ? undefined
        : Number(draftFilters.minPrice);
    const maxPrice =
      draftFilters.maxPrice.trim() === ""
        ? undefined
        : Number(draftFilters.maxPrice);

    if (
      (minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0)) ||
      (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0)) ||
      (minPrice !== undefined &&
        maxPrice !== undefined &&
        minPrice > maxPrice)
    ) {
      setFilterMessage("Enter a valid minimum and maximum price.");
      return;
    }

    setFilterMessage("");
    setFilters({ ...draftFilters, minPrice, maxPrice });
    setFiltersOpen(false);
  };

  const resetFilters = () => {
    const reset: ProductCatalogFilters = {
      q: "",
      category: "",
      size: "",
      availability: "all",
      sort: filters.sort,
    };
    setDraftFilters(toFilterFormValues(reset));
    setFilters(reset);
    setFilterMessage("");
  };

  const changeSort = (value: string) => {
    const sort = value as ProductSort;
    setFilters((current) => ({ ...current, sort }));
    setDraftFilters((current) => ({ ...current, sort }));
  };

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 pb-20 sm:px-6 lg:px-10">
      <div className="border-y border-stone-200 py-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-stone-600" aria-live="polite">
            {isLoading ? (
              "Updating collection..."
            ) : (
              <>
                <span className="font-medium text-stone-900">{total}</span>{" "}
                {total === 1 ? "piece" : "pieces"}
              </>
            )}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="collection-filters"
              className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-stone-300 px-4 text-sm text-stone-800 transition hover:border-stone-700"
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              Filter
              {activeFilterCount > 0 ? (
                <span className="text-xs text-stone-500">
                  ({activeFilterCount})
                </span>
              ) : null}
            </button>

            <label className="flex min-h-10 items-center gap-2 rounded-sm border border-stone-300 px-3 text-sm text-stone-600">
              <span className="whitespace-nowrap">Sort by</span>
              <select
                value={filters.sort}
                onChange={(event) => changeSort(event.target.value)}
                className="max-w-[190px] bg-transparent py-2 text-sm text-stone-900 outline-none"
                aria-label="Sort products"
              >
                <option value="newest">New Arrival</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="popularity">Popularity</option>
              </select>
            </label>
          </div>
        </div>

        {filtersOpen ? (
          <form
            id="collection-filters"
            onSubmit={applyFilters}
            className="mt-5 grid gap-4 border-t border-stone-200 pt-5 sm:grid-cols-2 lg:grid-cols-5"
          >
            <label className="text-xs font-medium uppercase tracking-wide text-stone-600">
              Search
              <input
                type="search"
                value={draftFilters.q}
                onChange={(event) =>
                  setDraftFilters((current) => ({
                    ...current,
                    q: event.target.value,
                  }))
                }
                placeholder="Search products"
                className={fieldClassName}
              />
            </label>

            <label className="text-xs font-medium uppercase tracking-wide text-stone-600">
              Category
              <select
                value={draftFilters.category}
                onChange={(event) =>
                  setDraftFilters((current) => ({
                    ...current,
                    category: event.target.value,
                  }))
                }
                className={fieldClassName}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <fieldset className="text-xs font-medium uppercase tracking-wide text-stone-600">
              <legend>Price range</legend>
              <div className="mt-1 flex gap-2">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={draftFilters.minPrice}
                  onChange={(event) =>
                    setDraftFilters((current) => ({
                      ...current,
                      minPrice: event.target.value,
                    }))
                  }
                  placeholder="Min"
                  aria-label="Minimum price"
                  className={fieldClassName}
                />
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={draftFilters.maxPrice}
                  onChange={(event) =>
                    setDraftFilters((current) => ({
                      ...current,
                      maxPrice: event.target.value,
                    }))
                  }
                  placeholder="Max"
                  aria-label="Maximum price"
                  className={fieldClassName}
                />
              </div>
            </fieldset>

            <label className="text-xs font-medium uppercase tracking-wide text-stone-600">
              Size
              <select
                value={draftFilters.size}
                onChange={(event) =>
                  setDraftFilters((current) => ({
                    ...current,
                    size: event.target.value,
                  }))
                }
                className={fieldClassName}
              >
                <option value="">All sizes</option>
                {sizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-col justify-end gap-3">
              <label className="flex items-center gap-2 text-sm text-stone-700">
                <input
                  type="checkbox"
                  checked={draftFilters.availability === "in-stock"}
                  onChange={(event) =>
                    setDraftFilters((current) => ({
                      ...current,
                      availability: event.target.checked ? "in-stock" : "all",
                    }))
                  }
                  className="h-4 w-4 accent-stone-900"
                />
                In stock only
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-sm text-stone-600 underline underline-offset-4"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="rounded-sm bg-stone-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-stone-700"
                >
                  Apply filters
                </button>
              </div>
            </div>
            {filterMessage ? (
              <p className="text-sm text-red-700 sm:col-span-2 lg:col-span-5">
                {filterMessage}
              </p>
            ) : null}
          </form>
        ) : null}
      </div>

      {error ? (
        <div className="py-16 text-center" role="alert">
          <p className="text-stone-700">{error}</p>
          <button
            type="button"
            onClick={() => setRetryRevision((revision) => revision + 1)}
            className="mt-4 text-sm font-medium text-stone-900 underline underline-offset-4"
          >
            Retry
          </button>
        </div>
      ) : isLoading ? (
        <div className="mt-7 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <ProductSkeleton key={index} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-serif text-2xl text-stone-900">
            No pieces found
          </p>
          <p className="mt-2 text-sm text-stone-600">
            Try changing or clearing your filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 text-sm font-medium text-stone-900 underline underline-offset-4"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="mt-7 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 md:gap-y-10 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} layout="grid" />
            ))}
            {isLoadingMore
              ? Array.from({ length: 4 }, (_, index) => (
                  <ProductSkeleton key={`more-${index}`} />
                ))
              : null}
          </div>

          <div
            ref={sentinelRef}
            className="flex min-h-20 items-center justify-center py-8"
            aria-live="polite"
          >
            {isLoadingMore ? (
              <p className="text-sm text-stone-500">Loading more pieces…</p>
            ) : loadMoreError ? (
              <div className="text-center">
                <p className="text-sm text-stone-600">{loadMoreError}</p>
                <button
                  type="button"
                  onClick={() => void loadMore()}
                  className="mt-2 text-sm font-medium underline underline-offset-4"
                >
                  Retry loading
                </button>
              </div>
            ) : hasMore ? (
              <span className="sr-only">More products will load as you scroll.</span>
            ) : (
              <p className="text-sm text-stone-500">
                You&apos;ve reached the end of this collection.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function ProductSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="aspect-[3/4] bg-stone-100" />
      <div className="mt-4 h-4 w-3/4 bg-stone-100" />
      <div className="mt-2 h-3 w-1/2 bg-stone-100" />
      <div className="mt-4 h-10 w-full bg-stone-100" />
    </div>
  );
}

export function CollectionBanner() {
  return (
    <section
      aria-labelledby="collection-title"
      className="relative hidden h-[130px] w-full overflow-hidden bg-[#5c0b1c] sm:block lg:h-[170px]"
    >
      <div className="absolute inset-y-0 left-0 w-[25%] sm:w-[22%]">
        <Image
          src="/banners/Pashmoda5.webp"
          alt="Model wearing an embroidered winter shawl"
          fill
          sizes="(max-width: 1023px) 25vw, 22vw"
          className="object-cover object-[center_18%]"
        />
        <div className="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-r from-transparent to-[#5c0b1c]" />
      </div>
      <div className="absolute inset-y-0 right-0 w-[25%] sm:w-[22%]">
        <Image
          src="/banners/Pashmoda7.webp"
          alt="Model wearing a richly embroidered winter shawl"
          fill
          sizes="(max-width: 1023px) 25vw, 22vw"
          className="object-cover object-[center_18%]"
        />
        <div className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-l from-transparent to-[#5c0b1c]" />
      </div>
      <h1
        id="collection-title"
        className="absolute inset-0 flex items-center justify-center px-4 text-center font-serif text-2xl font-medium uppercase tracking-[0.08em] text-white sm:text-3xl lg:text-4xl"
      >
        Winter Collection
      </h1>
    </section>
  );
}

export function FeaturedCollections() {
  const collections = [
    {
      title: "Fabrics: Winter Collection",
      image: "/banners/img1.webp",
      href: "/collections?category=Fabrics",
      alt: "Winter fabric shawl collection",
    },
    {
      title: "Ready To Wear: Winter Collection",
      image: "/banners/img3.webp",
      href: "/collections?category=Ready%20To%20Wear",
      alt: "Winter ready-to-wear shawl collection",
    },
  ];

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-7 lg:px-10 lg:py-8">
      <div className="mx-auto flex max-w-2xl flex-row items-start justify-center gap-4 sm:gap-10">
        {collections.map((collection) => (
          <Link
            key={collection.title}
            href={collection.href}
            className="group flex w-[155px] flex-col items-center text-center sm:w-[190px]"
          >
            <span className="relative block aspect-square w-20 overflow-hidden rounded-full bg-stone-100 ring-1 ring-stone-200 sm:w-[95px] lg:w-[110px]">
              <Image
                src={collection.image}
                alt={collection.alt}
                fill
                sizes="(max-width: 639px) 80px, (max-width: 1023px) 95px, 110px"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </span>
            <span className="mt-2.5 text-sm font-medium leading-5 text-stone-800 transition-colors group-hover:text-stone-500 sm:text-base">
              {collection.title}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
