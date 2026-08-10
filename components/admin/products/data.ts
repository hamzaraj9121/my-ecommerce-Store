import { ProductType } from "./types";

export const INITIAL_PRODUCTS: ProductType[] = [
  {
    _id: "demo-1",
    name: "Classic Urban Leather Jacket",
    slug: "classic-urban-leather-jacket",
    category: "Men",
    brand: "UrbanStyle",
    colors: ["Black", "Dark Brown"],
    description: "Premium handcrafted genuine leather jacket with smooth satin lining and durable silver zippers.",
    price: 189.99,
    discountPrice: 149.99,
    stock: 18,
    images: [
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=800&q=80",
    ],
    createdAt: new Date().toISOString(),
  },
  {
    _id: "demo-2",
    name: "Aura Wireless Noise-Canceling Headphones",
    slug: "aura-wireless-headphones",
    category: "Accessories",
    brand: "AuraTech",
    colors: ["Space Gray", "Matte White", "Navy Blue"],
    description: "Immersive high-fidelity audio with 40-hour battery life, active noise cancellation, and ergonomic memory foam cushions.",
    price: 249.00,
    discountPrice: null,
    stock: 4,
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    ],
    createdAt: new Date().toISOString(),
  },
  {
    _id: "demo-3",
    name: "FlexRun Precision Sneakers",
    slug: "flexrun-precision-sneakers",
    category: "Shoes",
    brand: "StrideX",
    colors: ["Neon Green", "Stealth Black", "White"],
    description: "Lightweight mesh running shoes engineered for maximum energy return and optimal arch support.",
    price: 129.50,
    discountPrice: 99.00,
    stock: 35,
    images: [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=800&q=80",
    ],
    createdAt: new Date().toISOString(),
  },
  {
    _id: "demo-4",
    name: "Silk Minimalist Evening Gown",
    slug: "silk-minimalist-evening-gown",
    category: "Women",
    brand: "Elégance",
    colors: ["Emerald Green", "Ruby Red"],
    description: "Elegant silk gown featuring a flattering asymmetric neckline and subtle floor-length drape.",
    price: 299.00,
    discountPrice: null,
    stock: 0,
    images: [
      "https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80",
    ],
    createdAt: new Date().toISOString(),
  },
];

export const PRESET_CATEGORIES = [
  "Men",
  "Women",
  "Kids",
  "Shoes",
  "Accessories",
  "Sale",
  "Electronics",
  "Home",
];

export const SAMPLE_IMAGE_PRESETS = [
  { name: "Jacket", url: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80" },
  { name: "Red Sneaker", url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80" },
  { name: "Headphones", url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80" },
  { name: "Watch", url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80" },
];
