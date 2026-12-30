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
import {
  PRODUCT_IMAGE_MAX_BYTES,
  PRODUCT_IMAGE_MAX_COUNT,
  type ProductImageAsset,
} from "@/lib/cloudinaryImageValidation";
import { moveProductImage } from "@/lib/productImages";

export type { ProductType };

interface ProductImageUploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId: string;
  allowedFormats: string;
  signature: string;
}

function isProductImageUploadSignature(
  value: unknown
): value is ProductImageUploadSignature {
  return (
    typeof value === "object" &&
    value !== null &&
    "cloudName" in value &&
    typeof value.cloudName === "string" &&
    "apiKey" in value &&
    typeof value.apiKey === "string" &&
    "timestamp" in value &&
    typeof value.timestamp === "number" &&
    "folder" in value &&
    typeof value.folder === "string" &&
    "publicId" in value &&
    typeof value.publicId === "string" &&
    "allowedFormats" in value &&
    typeof value.allowedFormats === "string" &&
    "signature" in value &&
    typeof value.signature === "string"
  );
}

function isProductImageAsset(value: unknown): value is ProductImageAsset {
  return (
    typeof value === "object" &&
    value !== null &&
    "url" in value &&
    typeof value.url === "string" &&
    "publicId" in value &&
    typeof value.publicId === "string"
  );
}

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
  const [imageAssets, setImageAssets] = useState<ProductImageAsset[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingImageName, setUploadingImageName] = useState("");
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
      const res = await fetch("/api/products?includeImageAssets=1", {
        cache: "no-store",
      });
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
    if (uploadingImages) return;
    const targetUrl = urlToAdd || imageUrlInput.trim();
    if (targetUrl) {
      if (images.includes(targetUrl)) {
        if (!urlToAdd) setImageUrlInput("");
        return;
      }
      if (images.length >= PRODUCT_IMAGE_MAX_COUNT) {
        showToast(`Products can have up to ${PRODUCT_IMAGE_MAX_COUNT} images.`, "error");
        return;
      }
      setImages((current) => [...current, targetUrl]);
      if (!urlToAdd) setImageUrlInput("");
    }
  };

  const removeImage = (indexToRemove: number) => {
    const removedUrl = images[indexToRemove];
    setImages((current) => current.filter((_, idx) => idx !== indexToRemove));
    setImageAssets((current) =>
      current.filter((asset) => asset.url !== removedUrl)
    );
  };

  const reorderImage = (index: number, direction: -1 | 1) => {
    setImages((current) =>
      moveProductImage(current, index, index + direction)
    );
  };

  const uploadCloudinaryFile = (
    file: File,
    params: {
      cloudName: string;
      apiKey: string;
      timestamp: number;
      folder: string;
      publicId: string;
      allowedFormats: string;
      signature: string;
    }
  ): Promise<{ publicId: string; url: string }> =>
    new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", params.apiKey);
      formData.append("timestamp", String(params.timestamp));
      formData.append("folder", params.folder);
      formData.append("public_id", params.publicId);
      formData.append("allowed_formats", params.allowedFormats);
      formData.append("signature", params.signature);

      const request = new XMLHttpRequest();
      request.open(
        "POST",
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(params.cloudName)}/image/upload`
      );
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          setUploadProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
      request.onerror = () => reject(new Error("Cloudinary upload failed."));
      request.onload = () => {
        let response: unknown;
        try {
          response = JSON.parse(request.responseText);
        } catch {
          reject(new Error("Cloudinary returned an invalid upload response."));
          return;
        }

        if (
          request.status < 200 ||
          request.status >= 300 ||
          typeof response !== "object" ||
          response === null ||
          !("secure_url" in response) ||
          typeof response.secure_url !== "string" ||
          !("public_id" in response) ||
          typeof response.public_id !== "string"
        ) {
          const message =
            typeof response === "object" &&
            response !== null &&
            "error" in response &&
            typeof response.error === "object" &&
            response.error !== null &&
            "message" in response.error &&
            typeof response.error.message === "string"
              ? response.error.message
              : "Cloudinary upload failed.";
          reject(new Error(message));
          return;
        }

        resolve({ url: response.secure_url, publicId: response.public_id });
      };
      request.send(formData);
    });

  const handleUploadImages = async (files: FileList | null) => {
    const selectedFiles = Array.from(files ?? []);
    if (selectedFiles.length === 0) return;

    if (images.length + selectedFiles.length > PRODUCT_IMAGE_MAX_COUNT) {
      showToast(`Products can have up to ${PRODUCT_IMAGE_MAX_COUNT} images.`, "error");
      return;
    }

    const invalidFile = selectedFiles.find(
      (file) =>
        file.size > PRODUCT_IMAGE_MAX_BYTES ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    );
    if (invalidFile) {
      showToast(
        `${invalidFile.name} must be a JPG, PNG, or WebP image no larger than 3 MB.`,
        "error"
      );
      return;
    }

    setUploadingImages(true);
    setUploadProgress(0);
    try {
      for (const file of selectedFiles) {
        setUploadingImageName(file.name);
        const signatureResponse = await fetch(
          "/api/admin/cloudinary/signature",
          { method: "POST", cache: "no-store" }
        );
        const signatureData: unknown = await signatureResponse.json();
        if (
          !signatureResponse.ok ||
          !isProductImageUploadSignature(signatureData)
        ) {
          const errorMessage =
            typeof signatureData === "object" &&
            signatureData !== null &&
            "message" in signatureData &&
            typeof signatureData.message === "string"
              ? signatureData.message
              : "Could not authorize the image upload.";
          throw new Error(
            errorMessage
          );
        }

        const uploadedAsset = await uploadCloudinaryFile(file, signatureData);
        const verifyResponse = await fetch("/api/admin/cloudinary/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(uploadedAsset),
        });
        const verifiedAsset: unknown = await verifyResponse.json();
        if (!verifyResponse.ok || !isProductImageAsset(verifiedAsset)) {
          const errorMessage =
            typeof verifiedAsset === "object" &&
            verifiedAsset !== null &&
            "message" in verifiedAsset &&
            typeof verifiedAsset.message === "string"
              ? verifiedAsset.message
              : "The uploaded image could not be verified.";
          throw new Error(
            errorMessage
          );
        }

        const asset = verifiedAsset;
        setImages((current) => [...current, asset.url]);
        setImageAssets((current) => [...current, asset]);
        setUploadProgress(0);
      }
      showToast(
        selectedFiles.length === 1
          ? "Image uploaded and verified."
          : "Images uploaded and verified."
      );
    } catch (error) {
      console.error("Cloudinary product image upload failed:", error);
      showToast(
        error instanceof Error ? error.message : "Cloudinary image upload failed.",
        "error"
      );
    } finally {
      setUploadingImages(false);
      setUploadingImageName("");
      setUploadProgress(0);
    }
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
    setImageAssets([]);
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
    setImageAssets(product.imageAssets || []);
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
      imageAssets: imageAssets.filter((asset) => finalImages.includes(asset.url)),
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
        res.headers.get("X-Image-Cleanup-Warning") === "true"
          ? `Product saved, but some unused Cloudinary images could not be deleted.`
          : `Product "${savedProduct.name}" ${editingProduct ? "updated" : "added"} successfully!`,
        res.headers.get("X-Image-Cleanup-Warning") === "true" ? "error" : "success"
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
      showToast(
        response.headers.get("X-Image-Cleanup-Warning") === "true"
          ? "Product removed, but some unused Cloudinary images could not be deleted."
          : "Product removed",
        response.headers.get("X-Image-Cleanup-Warning") === "true"
          ? "error"
          : "success"
      );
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
        imageAssets={imageAssets}
        imageUrlInput={imageUrlInput}
        setImageUrlInput={setImageUrlInput}
        addImageUrl={addImageUrl}
        removeImage={removeImage}
        reorderImage={reorderImage}
        onUploadImages={handleUploadImages}
        uploadingImages={uploadingImages}
        uploadProgress={uploadProgress}
        uploadingImageName={uploadingImageName}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
