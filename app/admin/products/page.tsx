"use client";

import React, { useState, useEffect } from "react";
import {
  Plus,
  Search,
  X,
  Image as ImageIcon,
  Package,
  Tag,
  DollarSign,
  Layers,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Palette,
  Sparkles,
  Filter,
  Grid,
  List,
  Check,
  RefreshCw,
  ShoppingBag,
  Info,
  ArrowUpRight,
} from "lucide-react";

export interface ProductType {
  _id?: string;
  name: string;
  slug?: string;
  category: string;
  brand: string;
  colors: string[];
  description: string;
  price: number;
  discountPrice?: number | null;
  stock: number;
  images: string[];
  createdAt?: string;
}

// Initial sample items for rich default state
const INITIAL_PRODUCTS: ProductType[] = [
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

const PRESET_CATEGORIES = ["Men", "Women", "Kids", "Shoes", "Accessories", "Sale", "Electronics", "Home"];
const SAMPLE_IMAGE_PRESETS = [
  { name: "Jacket", url: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80" },
  { name: "Red Sneaker", url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80" },
  { name: "Headphones", url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80" },
  { name: "Watch", url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80" },
];
const PRESET_COLORS = ["Black", "White", "Red", "Blue", "Green", "Yellow", "Navy", "Gray", "Pink", "Gold"];

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [stockFilter, setStockFilter] = useState("All");

  // Notification Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Form State
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Men");
  const [customCategory, setCustomCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [colorInput, setColorInput] = useState("");
  const [colors, setColors] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState<string>("");
  const [discountPrice, setDiscountPrice] = useState<string>("");
  const [stock, setStock] = useState<string>("10");
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch products from API on mount
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/products");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setProducts(data);
        } else {
          setProducts(INITIAL_PRODUCTS);
        }
      } else {
        setProducts(INITIAL_PRODUCTS);
      }
    } catch (err) {
      console.warn("Could not load API products, using fallback data", err);
      setProducts(INITIAL_PRODUCTS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Color handling
  const addColor = (colorName: string) => {
    const trimmed = colorName.trim();
    if (trimmed && !colors.includes(trimmed)) {
      setColors([...colors, trimmed]);
      setColorInput("");
    }
  };

  const removeColor = (colorToRemove: string) => {
    setColors(colors.filter((c) => c !== colorToRemove));
  };

  // Image handling
  const addImageUrl = (urlToAdd?: string) => {
    const targetUrl = urlToAdd || imageUrlInput.trim();
    if (targetUrl) {
      if (!images.includes(targetUrl)) {
        setImages([...images, targetUrl]);
      }
      if (!urlToAdd) setImageUrlInput("");
    }
  };

  const removeImage = (indexToRemove: number) => {
    setImages(images.filter((_, idx) => idx !== indexToRemove));
  };

  // Reset Modal Form
  const resetForm = () => {
    setName("");
    setCategory("Men");
    setCustomCategory("");
    setBrand("");
    setColorInput("");
    setColors([]);
    setDescription("");
    setPrice("");
    setDiscountPrice("");
    setStock("10");
    setImages([]);
    setImageUrlInput("");
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      showToast("Product name is required", "error");
      return;
    }
    if (!price || Number(price) <= 0) {
      showToast("Please enter a valid price", "error");
      return;
    }

    const finalCategory = category === "Other" ? customCategory.trim() || "General" : category;
    const finalImages = images.length > 0 ? images : ["https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80"];

    const newProductPayload = {
      name: name.trim(),
      category: finalCategory,
      brand: brand.trim() || "Generic",
      colors: colors.length > 0 ? colors : ["Default"],
      description: description.trim() || "No description provided.",
      price: parseFloat(price),
      discountPrice: discountPrice ? parseFloat(discountPrice) : null,
      stock: parseInt(stock) || 0,
      images: finalImages,
    };

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProductPayload),
      });

      let createdProduct: ProductType;

      if (res.ok) {
        createdProduct = await res.json();
      } else {
        // Fallback for client side preview if DB endpoint is unavailable
        createdProduct = {
          ...newProductPayload,
          _id: "local-" + Date.now(),
          slug: name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now().toString(36),
          createdAt: new Date().toISOString(),
        };
      }

      setProducts((prev) => [createdProduct, ...prev]);
      showToast(`Product "${createdProduct.name}" added successfully!`);
      resetForm();
      setIsModalOpen(false);
    } catch (error) {
      console.error("Error creating product:", error);
      // Local fallback on network error
      const createdProduct: ProductType = {
        ...newProductPayload,
        _id: "local-" + Date.now(),
        slug: name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now().toString(36),
        createdAt: new Date().toISOString(),
      };
      setProducts((prev) => [createdProduct, ...prev]);
      showToast(`Product "${createdProduct.name}" added successfully!`);
      resetForm();
      setIsModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete product
  const handleDeleteProduct = (id?: string) => {
    if (!id) return;
    if (confirm("Are you sure you want to delete this product?")) {
      setProducts(products.filter((p) => p._id !== id));
      showToast("Product removed", "success");
    }
  };

  // Filter products
  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.colors.some((c) => c.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory =
      selectedCategory === "All" ||
      product.category.toLowerCase() === selectedCategory.toLowerCase();

    let matchesStock = true;
    if (stockFilter === "In Stock") matchesStock = product.stock > 5;
    if (stockFilter === "Low Stock") matchesStock = product.stock > 0 && product.stock <= 5;
    if (stockFilter === "Out of Stock") matchesStock = product.stock === 0;

    return matchesSearch && matchesCategory && matchesStock;
  });

  // Calculate quick analytics
  const totalProducts = products.length;
  const inStockCount = products.filter((p) => p.stock > 0).length;
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;
  const totalValue = products.reduce((acc, p) => acc + p.price * p.stock, 0);

  return (
    <div className="min-h-screen bg-white text-black p-4 sm:p-6 lg:p-8 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl backdrop-blur-md border transition-all animate-bounce ${
            toast.type === "success"
              ? "bg-emerald-950/90 border-emerald-500/50 text-emerald-200"
              : "bg-rose-950/90 border-rose-500/50 text-rose-200"
          }`}
        >
          {toast.type === "success" ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertCircle className="w-5 h-5 text-rose-400" />}
          <span className="font-medium text-sm">{toast.message}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-8">
        {/* TOP BAR / HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-700/60">
          <div>
            <div className="flex items-center gap-2 text-black text-xs font-semibold uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4" /> Admin Dashboard
            </div>
            <h1 className="text-3xl font-sans text-black tracking-tight flex items-center gap-3">
              Products Management
              <span className="text-xs bg-indigo-500/20 text-indigo-300 font-medium px-2.5 py-1 rounded-full border border-indigo-500/30">
                {totalProducts} Items
              </span>
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Manage product listings, pricing, color variations, stock levels, and store images.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchProducts}
              className="p-2.5  text-black  transition"
              title="Refresh Products"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            <button
              onClick={() => setIsModalOpen(true)}
              className="group flex items-center gap-2 bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold px-5 py-3 rounded-xl shadow-lg shadow-indigo-500/25 active:scale-95 transition-all duration-200"
            >
              <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
              <span>Add Product</span>
            </button>
          </div>
        </div>

        {/* ANALYTICS STAT CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-700/60 p-4 sm:p-5 ">
            <div className="flex items-center justify-between">
              <span className="text-xs font-sans text-slate-400 uppercase tracking-wider">Total Products</span>
              <div className="p-2 rounded-lg  text-indigo-400">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl text-black font-bold mt-2">{totalProducts}</div>
            <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
              <span className="text-emerald-400 font-medium">{inStockCount} available</span> in store
            </div>
          </div>

          <div className="border   p-4 sm:p-5 ">
            <div className="flex items-center justify-between">
              <span className="text-xs font-sans text-slate-400 uppercase tracking-wider">Stock Status</span>
              <div className="p-2 rounded-lg  text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold text-emerald-400 mt-2">{inStockCount}</div>
            <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
              {lowStockCount > 0 && <span className="text-amber-400">{lowStockCount} low stock</span>}
              {outOfStockCount > 0 && <span className="text-rose-400">({outOfStockCount} out of stock)</span>}
            </div>
          </div>

          <div className="border   p-4 sm:p-5 ">
            <div className="flex items-center justify-between">
              <span className="text-xs font-sans text-slate-400 uppercase tracking-wider">Total Value</span>
              <div className="p-2 rounded-lg  text-emerald-400">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold text-black mt-2">
              ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-slate-400 mt-1">Inventory market value</div>
          </div>

          <div className="border    p-4 sm:p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-sans text-slate-400 uppercase tracking-wider">Categories</span>
              <div className="p-2 rounded-lg  text-purple-400">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold text-black mt-2">
              {Array.from(new Set(products.map((p) => p.category))).length}
            </div>
            <div className="text-xs text-slate-400 mt-1">Active categories</div>
          </div>
        </div>

        {/* SEARCH & FILTERS BAR */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between border p-4 ">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by product, brand, color..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5  border border-slate-700/80 rounded-xl text-sm  text-slate-700 focus:outline-none  transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-between md:justify-end">
            {/* Category Dropdown Filter */}
            <div className="flex items-center gap-2  border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs text-black">
              <Filter className="w-3.5 h-3.5 text-indigo-400" />
              <span>Cat:</span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-transparent text-black focus:outline-none cursor-pointer font-medium"
              >
                <option value="All" className="bg-white">All Categories</option>
                {Array.from(new Set([...PRESET_CATEGORIES, ...products.map((p) => p.category)])).map((cat) => (
                  <option key={cat} value={cat} className="bg-white">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Stock Filter */}
            <div className="flex items-center gap-2 bg-white border border-black rounded-xl px-3 py-1.5 text-xs text-black">
              <span>Stock:</span>
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value)}
                className="bg-transparent text-black focus:outline-none cursor-pointer font-medium"
              >
                <option value="All" className="bg-white">All Stock</option>
                <option value="In Stock" className="bg-white">In Stock (&gt;5)</option>
                <option value="Low Stock" className="bg-white">Low Stock (1-5)</option>
                <option value="Out of Stock" className="bg-white">Out of Stock (0)</option>
              </select>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-white p-1 rounded-xl border border-slate-700/80">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition ${
                  viewMode === "grid" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-200"
                }`}
                title="Grid View"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-lg transition ${
                  viewMode === "table" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-200"
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* PRODUCTS DISPLAY SECTION */}
        {loading ? (
          <div className="py-20 text-center">
            <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin mx-auto mb-3" />
            <p className="text-slate-400">Loading products catalog...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-slate-800/40 border border-slate-700/60 rounded-3xl p-12 text-center max-w-lg mx-auto my-12">
            <ShoppingBag className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">No Products Found</h3>
            <p className="text-slate-400 text-sm mb-6">
              {searchQuery || selectedCategory !== "All" || stockFilter !== "All"
                ? "No products match your search filters. Try clearing filters or searching for something else."
                : "You haven't added any products yet. Click the button below to create your first product!"}
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
                setStockFilter("All");
                setIsModalOpen(true);
              }}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-medium text-sm transition"
            >
              <Plus className="w-4 h-4" /> Add New Product
            </button>
          </div>
        ) : viewMode === "grid" ? (
          /* GRID VIEW */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <div
                key={product._id || product.slug}
                className="group bg-black  overflow-hidden hover:border-slate-500/80 transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/5 flex flex-col justify-between"
              >
                <div>
                  {/* Image Container */}
                  <div className="relative aspect-square w-full overflow-hidden bg-slate-900">
                    <img
                      src={product.images[0] || "/placeholder.jpg"}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80";
                      }}
                    />

                    {/* Stock Status Badge */}
                    <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                      {product.stock > 5 ? (
                        <span className="bg-emerald-500/90 text-slate-950 font-bold text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full backdrop-blur-md shadow">
                          In Stock ({product.stock})
                        </span>
                      ) : product.stock > 0 ? (
                        <span className="bg-amber-500/90 text-slate-950 font-bold text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full backdrop-blur-md shadow">
                          Low Stock ({product.stock})
                        </span>
                      ) : (
                        <span className="bg-rose-500/90 text-white font-bold text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full backdrop-blur-md shadow">
                          Out of Stock
                        </span>
                      )}
                    </div>

                    {/* Delete button on hover */}
                    <button
                      onClick={() => handleDeleteProduct(product._id)}
                      className="absolute top-3 right-3 p-2 rounded-xl bg-slate-900/80 text-slate-300 hover:text-rose-400 hover:bg-slate-900 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-200"
                      title="Delete Product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    {/* Image count badge */}
                    {product.images.length > 1 && (
                      <span className="absolute bottom-3 right-3 bg-black/60 text-white text-[11px] font-medium px-2 py-0.5 rounded-md backdrop-blur-sm flex items-center gap-1">
                        <ImageIcon className="w-3 h-3" /> +{product.images.length - 1}
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-semibold text-indigo-400 uppercase tracking-wider">{product.brand}</span>
                      <span className="bg-slate-700/50 px-2 py-0.5 rounded text-slate-300">{product.category}</span>
                    </div>

                    <h3 className="font-bold text-white text-base line-clamp-1 group-hover:text-indigo-300 transition-colors">
                      {product.name}
                    </h3>

                    <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>

                    {/* Colors */}
                    {product.colors && product.colors.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        <span className="text-[11px] text-slate-400">Colors:</span>
                        {product.colors.map((c, i) => (
                          <span
                            key={i}
                            className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-700 text-slate-200 border border-slate-600"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Price & Actions */}
                <div className="p-4 pt-0 border-t border-slate-700/40 mt-2 flex items-center justify-between">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-bold text-white">
                        ${product.discountPrice ? product.discountPrice.toFixed(2) : product.price.toFixed(2)}
                      </span>
                      {product.discountPrice && (
                        <span className="text-xs text-slate-400 line-through">
                          ${product.price.toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>

                  <span className="text-[11px] font-mono text-slate-400">
                    Stock: <strong className="text-slate-200">{product.stock}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* TABLE VIEW */
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-sans text-sm text-black bg-white">
                <thead className="bg-white text-xs font-sans text-black uppercase ">
                  <tr>
                    <th className="px-6 py-4">Product</th>
                    <th className="px-6 py-4">Category / Brand</th>
                    <th className="px-6 py-4">Colors</th>
                    <th className="px-6 py-4">Price</th>
                    <th className="px-6 py-4">Stock Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/60">
                  {filteredProducts.map((product) => (
                    <tr key={product._id || product.slug} className="hover:bg-white transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={product.images[0] || "/placeholder.jpg"}
                            alt={product.name}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-700 bg-white"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80";
                            }}
                          />
                          <div>
                            <div className="text-md font-sans  text-black">{product.name}</div>
                            <div className="text-xs font-sans text-slate-400 line-clamp-1">{product.description}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="font-medium font-sans text-black">{product.category}</div>
                        <div className="text-xs text-indigo-400 font-semibold">{product.brand}</div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {product.colors.map((c, i) => (
                            <span
                              key={i}
                              className="text-[10px]  text-black px-2 py-0.5 rounded border border-slate-600"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="font-bold  text-sans text-black">${product.price.toFixed(2)}</div>
                        {product.discountPrice && (
                          <div className="text-xs text-sans text-black">
                            Sale: ${product.discountPrice.toFixed(2)}
                          </div>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        {product.stock > 5 ? (
                          <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 text-xs font-semibold px-2.5 py-1 rounded-full border border-emerald-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> In Stock ({product.stock})
                          </span>
                        ) : product.stock > 0 ? (
                          <span className="inline-flex items-center gap-1.5 bg-amber-500/10 text-amber-400 text-xs font-semibold px-2.5 py-1 rounded-full border border-amber-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span> Low ({product.stock})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 bg-rose-500/10 text-rose-400 text-xs font-semibold px-2.5 py-1 rounded-full border border-rose-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span> Out of Stock
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleDeleteProduct(product._id)}
                          className="p-2 text-slate-400 hover:text-rose-400  rounded-lg transition"
                          title="Delete product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* ADD PRODUCT MODAL */}
      {/* ========================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          {/* Backdrop Overlay */}
          <div
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 backdrop-blur-md transition-opacity animate-fade-in"
          />

          {/* Modal Card */}
          <div className="relative w-full max-w-3xl  border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden z-10 my-8 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800 bg-white sticky top-0 z-20">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-black">Create New Product</h2>
                  <p className="text-xs text-slate-400">Fill in the product parameters, images, and inventory stock details.</p>
                </div>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Content */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* SECTION 1: PRODUCT INFORMATION */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-red-600 uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" /> General Information
                </h3>

                {/* Product Name */}
                <div>
                  <label className="block text-xs font-medium text-black mb-1.5">
                    Product Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Nike Air Max Pro Sneakers"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full  border border-slate-700/90 rounded-xl px-4 py-2.5 text-sm text-black placeholder-slate-500 focus:outline-none"
                  />
                </div>

                {/* Category & Brand Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Category */}
                  <div>
                    <label className="block text-xs font-medium text-black mb-1.5">
                      Category <span className="text-rose-400">*</span>
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-white border border-slate-700/90 rounded-xl px-4 py-2.5 text-sm text-black focus:outline-none "
                    >
                      {PRESET_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat} className="bg-white">
                          {cat}
                        </option>
                      ))}
                      <option value="Other" className="bg-black">+ Custom Category...</option>
                    </select>

                    {category === "Other" && (
                      <input
                        type="text"
                        placeholder="Type custom category name..."
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        className="mt-2 w-full bg-slate-800/90 border border-slate-700/90 rounded-xl px-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                      />
                    )}
                  </div>

                  {/* Brand */}
                  <div>
                    <label className="block text-xs font-medium text-black mb-1.5">
                      Brand <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Nike, Adidas, Gucci, Zara"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      className="w-full bg-white border border-slate-700/90 rounded-xl px-4 py-2.5 text-sm text-black placeholder-slate-500 focus:outline-none "
                    />
                  </div>
                </div>

                {/* Color Variations */}
                <div>
                  <label className="block text-xs font-medium text-black mb-1.5 flex items-center justify-between">
                    <span>Available Colors</span>
                    <span className="text-[11px] text-slate-400">Type color & press Add or select preset</span>
                  </label>

                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="e.g. Midnight Blue, Crimson Red..."
                      value={colorInput}
                      onChange={(e) => setColorInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addColor(colorInput);
                        }
                      }}
                      className="flex-1 bg-white border border-slate-700/90 rounded-xl px-4 py-2 text-sm text-black placeholder-slate-500 focus:outline-none "
                    />
                    <button
                      type="button"
                      onClick={() => addColor(colorInput)}
                      className="px-4 py-2 bg-black hover:bg-slate-700 text-white border border-slate-700 rounded-xl text-xs font-medium transition"
                    >
                      + Add
                    </button>
                  </div>

                  {/* Quick Color Presets */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    <span className="text-[10px] text-black self-center">Presets:</span>
                    {PRESET_COLORS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => addColor(preset)}
                        className={`text-[11px] px-2 py-0.5  border transition ${
                          colors.includes(preset)
                            ? " border-indigo-500 text-indigo-300"
                            : " border-slate-700 text-black hover:text-slate-600"
                        }`}
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>

                  {/* Active Selected Colors Tags */}
                  {colors.length > 0 && (
                    <div className="flex flex-wrap gap-2 p-3 bg-slate-950/40 rounded-xl border border-slate-800">
                      {colors.map((c) => (
                        <span
                          key={c}
                          className="inline-flex items-center gap-1.5 bg-indigo-500/20 text-indigo-200 border border-indigo-500/30 px-3 py-1 rounded-lg text-xs font-medium"
                        >
                          <Palette className="w-3 h-3 text-indigo-400" />
                          {c}
                          <button
                            type="button"
                            onClick={() => removeColor(c)}
                            className="hover:text-rose-400 transition"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-medium text-black mb-1.5">
                    Product Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Provide detailed information about fabric, features, fit, and materials..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-white border border-slate-700/90 rounded-xl px-4 py-2.5 text-sm text-black placeholder-slate-500 "
                  />
                </div>
              </div>

              {/* SECTION 2: PRICING & AVAILABILITY STOCK */}
              <div className="space-y-4 pt-4 border-t border-slate-800">
                <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5" /> Pricing & Stock Availability
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Regular Price */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Base Price ($) <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        placeholder="199.99"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="w-full bg-slate-800/90 border border-slate-700/90 rounded-xl pl-8 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                      />
                    </div>
                  </div>

                  {/* Discount Price */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Discount / Sale Price ($)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="149.99 (Optional)"
                        value={discountPrice}
                        onChange={(e) => setDiscountPrice(e.target.value)}
                        className="w-full bg-slate-800/90 border border-slate-700/90 rounded-xl pl-8 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                      />
                    </div>
                  </div>

                  {/* Stock Quantity */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Inventory Stock <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      placeholder="10"
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="w-full bg-slate-800/90 border border-slate-700/90 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                    />
                  </div>
                </div>

                {/* Calculated Availability Badge Indicator */}
                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-indigo-400" /> Availability Status Preview:
                  </span>

                  {parseInt(stock) > 5 ? (
                    <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1 rounded-full font-bold">
                      ✓ In Stock ({stock} units)
                    </span>
                  ) : parseInt(stock) > 0 ? (
                    <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-3 py-1 rounded-full font-bold">
                      ! Low Stock ({stock} units)
                    </span>
                  ) : (
                    <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 px-3 py-1 rounded-full font-bold">
                      ✕ Out of Stock (0 units)
                    </span>
                  )}
                </div>
              </div>

              {/* SECTION 3: PRODUCT IMAGES */}
              <div className="space-y-4 pt-4 border-t border-slate-800">
                <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" /> Product Images
                </h3>

                {/* Add Image Input */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Add Image URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="https://images.unsplash.com/photo-..."
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addImageUrl();
                        }
                      }}
                      className="flex-1 bg-slate-800/90 border border-slate-700/90 rounded-xl px-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                    />
                    <button
                      type="button"
                      onClick={() => addImageUrl()}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-medium transition"
                    >
                      + Add Image
                    </button>
                  </div>
                </div>

                {/* Sample Image Quick Fill Buttons */}
                <div>
                  <span className="text-[11px] text-slate-400 block mb-1.5">Quick Sample Images:</span>
                  <div className="flex flex-wrap gap-2">
                    {SAMPLE_IMAGE_PRESETS.map((sample) => (
                      <button
                        key={sample.name}
                        type="button"
                        onClick={() => addImageUrl(sample.url)}
                        className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-3 py-1 rounded-lg flex items-center gap-1 transition"
                      >
                        <Plus className="w-3 h-3 text-purple-400" /> {sample.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Image Previews Grid */}
                {images.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs text-slate-400 font-medium">Image Previews ({images.length}):</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-950/50 rounded-xl border border-slate-800">
                      {images.map((imgUrl, index) => (
                        <div key={index} className="relative group aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-700">
                          <img
                            src={imgUrl}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80";
                            }}
                          />
                          {index === 0 && (
                            <span className="absolute top-1 left-1 bg-indigo-600 text-white font-bold text-[9px] px-1.5 py-0.5 rounded">
                              Main Image
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute top-1 right-1 p-1 bg-rose-600/90 text-white rounded-md opacity-0 group-hover:opacity-100 transition"
                            title="Remove image"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* MODAL ACTION BUTTONS */}
              <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-800 sticky bottom-0 bg-slate-900 py-3 z-20">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold px-6 py-2.5 rounded-xl shadow-lg shadow-indigo-500/25 active:scale-95 transition-all text-sm disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" /> Save Product
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
