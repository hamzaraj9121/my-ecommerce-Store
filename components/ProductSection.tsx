"use client";

import { useEffect, useState } from "react";
import ProductCard, { type ProductCardProduct } from "./ProductCard";

type ProductSectionKey = "new-arrivals" | "trending" | "gift-set";

const tabs: { label: string; value: ProductSectionKey }[] = [
  { label: "New Arrival", value: "new-arrivals" },
  { label: "Trending", value: "trending" },
  { label: "Gift Sets", value: "gift-set" },
];

function isProductCardProduct(value: unknown): value is ProductCardProduct {
  if (typeof value !== "object" || value === null) return false;

  const product = value as Record<string, unknown>;

  return (
    typeof product._id === "string" &&
    typeof product.slug === "string" &&
    typeof product.name === "string" &&
    typeof product.description === "string" &&
    typeof product.price === "number" &&
    (product.discountPrice === null ||
      product.discountPrice === undefined ||
      typeof product.discountPrice === "number") &&
    Array.isArray(product.images) &&
    product.images.every((image) => typeof image === "string")
  );
}

export default function ProductSection() {
  const [activeTab, setActiveTab] = useState<ProductSectionKey>("new-arrivals");
  const [products, setProducts] = useState<ProductCardProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadProducts = async () => {
      setProducts([]);
      setError(null);
      setIsLoading(true);

      try {
        const response = await fetch(`/api/products?section=${activeTab}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Failed to load products (${response.status})`);
        }

        const data: unknown = await response.json();
        if (!Array.isArray(data) || !data.every(isProductCardProduct)) {
          throw new Error("The products API returned an invalid response.");
        }

        setProducts(data);
      } catch (loadError) {
        if (controller.signal.aborted) return;

        console.error(`Could not load ${activeTab} products:`, loadError);
        setError("We couldn't load products. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadProducts();
    return () => controller.abort();
  }, [activeTab, retryCount]);

  return (
    <section className="max-w bg-white mx-auto py-14 px-5">
      <div className="mb-8 text-center">
        <p className="uppercase tracking-widest text-sm font-sans text-gray-500">
          Our Collection
        </p>

        <h2 className="text-2xl font-sans mt-2">Featured Products</h2>
      </div>

      <div className="flex justify-center items-center gap-8 mb-10">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setActiveTab(tab.value)}
            className={`relative pb-2 text-sm uppercase tracking-wider transition-all duration-300
              ${
                activeTab === tab.value
                  ? "text-black font-medium"
                  : "text-gray-400 hover:text-black"
              }
            `}
          >
            {tab.label}

            {activeTab === tab.value && (
              <span className="absolute left-0 right-0 -bottom-1 h-[1px] bg-black" />
            )}
          </button>
        ))}
      </div>

      <div
        key={activeTab}
        className="flex gap-6 overflow-x-auto pb-4 list-none
          [scrollbar-width:none]
          [-ms-overflow-style:none]
          [&::-webkit-scrollbar]:hidden
          animate-[fadeIn_0.5s_ease-in-out]"
      >
        {isLoading ? (
          <p className="w-full text-center text-gray-500 py-10">
            Loading products...
          </p>
        ) : error ? (
          <div className="w-full py-10 text-center">
            <p className="text-gray-500">{error}</p>
            <button
              type="button"
              onClick={() => setRetryCount((current) => current + 1)}
              className="mt-3 text-sm text-black underline"
            >
              Try again
            </button>
          </div>
        ) : products.length > 0 ? (
          products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))
        ) : (
          <p className="w-full text-center text-gray-500 py-10">
            No products available in this collection.
          </p>
        )}
      </div>
    </section>
  );
}
