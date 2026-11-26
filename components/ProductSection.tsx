
"use client";

import { useState } from "react";
import ProductCard from "./ProductCard";

interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  oldPrice?: number;
  image: string;
  rating: number;
  reviews: number;
  category: "newArrival" | "trending" | "giftSets";

}

const products: Product[] =  [
  {
    id: 1,
    name: "Elegant Pashmina Shawl",
     description: "A soft and elegant ",
    price: 2499,
    oldPrice: 2999,
    image: "/banners/img1.webp",
    category: "newArrival",
     rating: 4.8,
    reviews: 124,
  },
 {
    id: 7,
    name: "Aura Fapshion Shawl",
     description:  "perfect for winter wear.",
    price: 2499,
    oldPrice: 2999,
    image: "/banners/img1.webp",
    category: "trending",
     rating: 4.8,
    reviews: 124,
  },

  {
    id: 2,
    name: "Premium Winter Shawl",
     description: "A soft and elegant pashmina ",
    price: 2999,
    oldPrice: 3499,
    image: "/banners/img3.webp",
    category: "trending",
      rating: 4.8,
    reviews: 124,
  },

  {
    id: 3,
    name: "Luxury Shawl Gift Set",
     description: "A soft and elegant pashmina shawl perfect for winter wear.",
    price: 3999,
     oldPrice: 3499,
    image: "/banners/img22.webp",
    category: "giftSets",
     rating: 4.8,
    reviews: 124,
  },

  {
    id: 4,
    name: "Classic Pashmina",
     description: "A soft and elegant .",
    price: 2799,
     oldPrice: 3499,
    image: "/banners/img22.webp",
    category: "newArrival",
      rating: 4.8,
    reviews: 124,
  },

  {
    id: 5,
    name: "Embroidered Shawl",
     description: "A soft and elegant pashmina shawl perfect for winter wear.",
    price: 3299,
     oldPrice: 3499,
    image: "/banners/img22.webp",
    category: "trending",
      rating: 4.8,
    reviews: 124,
  },

  {
    id: 6,
    name: "Premium Gift Collection",
     description: "A soft and elegant pashmina shawl perfect for winter wear.",
    price: 4499,
     oldPrice: 3499,
    image: "/banners/img22.webp",
    category: "giftSets",
      rating: 4.8,
    reviews: 124,
  },
];


export default function ProductSection() {
  const [activeTab, setActiveTab] = useState("newArrival");

  const filteredProducts = products.filter(
    (product) => product.category === activeTab
  );

  return (
    <section className="max-w bg-white mx-auto py-14 px-5">
      
      {/* Section Heading */}
      <div className="mb-8 text-center">
        <p className="uppercase tracking-widest text-sm font-sans text-gray-500">
          Our Collection
        </p>

        <h2 className="text-2xl font-sans mt-2">
          Featured Products
        </h2>
      </div>

      {/* Collection Tabs */}
      <div className="flex justify-center items-center gap-8 mb-10">
        {[
          { label: "New Arrival", value: "newArrival" },
          { label: "Trending", value: "trending" },
          { label: "Gift Sets", value: "giftSets" },
        ].map((tab) => (
          <button
            key={tab.value}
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

            {/* Active underline */}
            {activeTab === tab.value && (
              <span className="absolute left-0 right-0 -bottom-1 h-[1px] bg-black" />
            )}
          </button>
        ))}
      </div>

      {/* Products */}
      <div
        key={activeTab}
        className="flex gap-6 overflow-x-auto pb-4 list-none
          [scrollbar-width:none]
          [-ms-overflow-style:none]
          [&::-webkit-scrollbar]:hidden
          animate-[fadeIn_0.5s_ease-in-out]"
      >
        {filteredProducts.length > 0 ? (
          filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
            />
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

