"use client";

import React, { useState, useEffect, useCallback } from "react";
import { RefreshCw, ShoppingBag, Plus } from "lucide-react";
import {
  ProductType,
  ToastType,
  ViewMode,
  ToastNotification,
  ProductsHeader,
  ProductsAnalytics,
  ProductsFilters,
  ProductGridView,
  ProductTableView,
  AddProductModal,
  PRESET_CATEGORIES,
} from "@/components/admin/products";

export type { ProductType };

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductType | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [stockFilter, setStockFilter] = useState("All");

  // Notification Toast
  const [toast, setToast] = useState<ToastType | null>(null);

  // Form State
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Men");
  const [customCategory, setCustomCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [colorInput, setColorInput] = useState("");
  const [colors, setColors] = useState<string[]>([]);
  const [sizes, setSizes] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState<string>("");
  const [discountPrice, setDiscountPrice] = useState<string>("");
  const [stock, setStock] = useState<string>("10");
  const [isTrending, setIsTrending] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // Fetch products from API on mount
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/products");
      if (res.ok) {
        const data = await res.json();
        setProducts(Array.isArray(data) ? data : []);
      } else {
        throw new Error("Failed to fetch products");
      }
    } catch (error) {
      console.error("Could not load API products:", error);
      setProducts([]);
      showToast("Could not load products from MongoDB", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchProducts();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [fetchProducts]);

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
    setSizes("");
    setDescription("");
    setPrice("");
    setDiscountPrice("");
    setStock("10");
    setIsTrending(false);
    setImages([]);
    setImageUrlInput("");
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (product: ProductType) => {
    setEditingProduct(product);
    setName(product.name);
    setCategory(PRESET_CATEGORIES.includes(product.category) ? product.category : "Other");
    setCustomCategory(PRESET_CATEGORIES.includes(product.category) ? "" : product.category);
    setBrand(product.brand);
    setColors(product.colors || []);
    setSizes(product.sizes?.join(", ") || "");
    setDescription(product.description);
    setPrice(String(product.price));
    setDiscountPrice(product.discountPrice == null ? "" : String(product.discountPrice));
    setStock(String(product.stock));
    setIsTrending(product.isTrending ?? false);
    setImages(product.images || []);
    setColorInput("");
    setImageUrlInput("");
    setIsModalOpen(true);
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
    const finalImages =
      images.length > 0
        ? images
        : ["https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80"];

    const productPayload = {
      name: name.trim(),
      category: finalCategory,
      brand: brand.trim() || "Generic",
      colors: colors.length > 0 ? colors : ["Default"],
      sizes: sizes
        .split(",")
        .map((size) => size.trim())
        .filter(Boolean),
      description: description.trim() || "No description provided.",
      price: parseFloat(price),
      discountPrice: discountPrice ? parseFloat(discountPrice) : null,
      stock: parseInt(stock) || 0,
      isTrending,
      images: finalImages,
    };

    setIsSubmitting(true);

    try {
      const res = await fetch(
        editingProduct?._id
          ? `/api/products/${editingProduct._id}`
          : "/api/products",
        {
        method: editingProduct ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productPayload),
        }
      );

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        throw new Error(
          errorData?.error || errorData?.message ||
            (editingProduct ? "Failed to update product" : "Failed to create product")
        );
      }

      const savedProduct: ProductType = await res.json();
      setProducts((prev) =>
        editingProduct
          ? prev.map((product) =>
              product._id === savedProduct._id ? savedProduct : product
            )
          : [savedProduct, ...prev]
      );
      showToast(
        `Product "${savedProduct.name}" ${editingProduct ? "updated" : "added"} successfully!`
      );
      resetForm();
      setEditingProduct(null);
      setIsModalOpen(false);
    } catch (error) {
      console.error("Error saving product:", error);
      showToast(
        error instanceof Error
          ? error.message
          : editingProduct
          ? "Failed to update product"
          : "Failed to create product",
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete product
  const handleDeleteProduct = async (id?: string) => {
    if (!id) {
      showToast("Product ID is missing; it cannot be deleted.", "error");
      return;
    }

    if (!confirm("Are you sure you want to delete this product?")) return;

    try {
      const response = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || "Failed to delete product");
      }

      setProducts((current) => current.filter((product) => product._id !== id));
      showToast("Product removed", "success");
    } catch (error) {
      console.error("Error deleting product:", error);
      showToast(
        error instanceof Error ? error.message : "Failed to delete product",
        "error"
      );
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

  return (
    <div className="min-h-screen bg-white text-black p-4 sm:p-6 lg:p-8 font-sans">
      {/* Toast Notification */}
      <ToastNotification toast={toast} />

      <div className="max-w-7xl mx-auto space-y-8">
        {/* TOP BAR / HEADER */}
        <ProductsHeader
          totalProducts={products.length}
          loading={loading}
          onRefresh={fetchProducts}
          onOpenModal={openCreateModal}
        />

        {/* ANALYTICS STAT CARDS */}
        <ProductsAnalytics products={products} />

        {/* SEARCH & FILTERS BAR */}
        <ProductsFilters
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          stockFilter={stockFilter}
          setStockFilter={setStockFilter}
          viewMode={viewMode}
          setViewMode={setViewMode}
          products={products}
        />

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
                openCreateModal();
              }}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-medium text-sm transition"
            >
              <Plus className="w-4 h-4" /> Add New Product
            </button>
          </div>
        ) : viewMode === "grid" ? (
          /* GRID VIEW */
          <ProductGridView
            products={filteredProducts}
            onDeleteProduct={handleDeleteProduct}
            onEditProduct={openEditModal}
          />
        ) : (
          /* TABLE VIEW */
          <ProductTableView
            products={filteredProducts}
            onDeleteProduct={handleDeleteProduct}
            onEditProduct={openEditModal}
          />
        )}
      </div>

      {/* ADD PRODUCT MODAL */}
      <AddProductModal
        isOpen={isModalOpen}
        isEditing={Boolean(editingProduct)}
        onClose={() => {
          setIsModalOpen(false);
          setEditingProduct(null);
          resetForm();
        }}
        onSubmit={handleSubmit}
        name={name}
        setName={setName}
        category={category}
        setCategory={setCategory}
        customCategory={customCategory}
        setCustomCategory={setCustomCategory}
        brand={brand}
        setBrand={setBrand}
        colorInput={colorInput}
        setColorInput={setColorInput}
        colors={colors}
        addColor={addColor}
        removeColor={removeColor}
        sizes={sizes}
        setSizes={setSizes}
        description={description}
        setDescription={setDescription}
        price={price}
        setPrice={setPrice}
        discountPrice={discountPrice}
        setDiscountPrice={setDiscountPrice}
        stock={stock}
        setStock={setStock}
        isTrending={isTrending}
        setIsTrending={setIsTrending}
        images={images}
        imageUrlInput={imageUrlInput}
        setImageUrlInput={setImageUrlInput}
        addImageUrl={addImageUrl}
        removeImage={removeImage}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
