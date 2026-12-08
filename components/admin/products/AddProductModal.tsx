"use client";

import React from "react";
import {
  Package,
  X,
  Tag,
  Palette,
  DollarSign,
  Info,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Check,
} from "lucide-react";
import { PRESET_CATEGORIES, SAMPLE_IMAGE_PRESETS } from "./data";

interface AddProductModalProps {
  isOpen: boolean;
  isEditing: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  // Form values
  name: string;
  setName: (val: string) => void;
  category: string;
  setCategory: (val: string) => void;
  customCategory: string;
  setCustomCategory: (val: string) => void;
  brand: string;
  setBrand: (val: string) => void;
  colorInput: string;
  setColorInput: (val: string) => void;
  colors: string[];
  addColor: (color: string) => void;
  removeColor: (color: string) => void;
  sizes: string;
  setSizes: (val: string) => void;
  description: string;
  setDescription: (val: string) => void;
  price: string;
  setPrice: (val: string) => void;
  discountPrice: string;
  setDiscountPrice: (val: string) => void;
  stock: string;
  setStock: (val: string) => void;
  isTrending: boolean;
  setIsTrending: (val: boolean) => void;
  images: string[];
  imageUrlInput: string;
  setImageUrlInput: (val: string) => void;
  addImageUrl: (url?: string) => void;
  removeImage: (index: number) => void;
  isSubmitting: boolean;
}

export const AddProductModal: React.FC<AddProductModalProps> = ({
  isOpen,
    isEditing,
  onClose,
  onSubmit,
  name,
  setName,
  category,
  setCategory,
  customCategory,
  setCustomCategory,
  brand,
  setBrand,
  colorInput,
  setColorInput,
  colors,
  addColor,
  removeColor,
  sizes,
  setSizes,
  description,
  setDescription,
  price,
  setPrice,
  discountPrice,
  setDiscountPrice,
  stock,
  setStock,
  isTrending,
  setIsTrending,
  images,
  imageUrlInput,
  setImageUrlInput,
  addImageUrl,
  removeImage,
  isSubmitting,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop Overlay */}
      <div
        onClick={onClose}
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
              <h2 className="text-xl font-bold text-black">
                {isEditing ? "Edit Product" : "Create New Product"}
              </h2>
              <p className="text-xs text-slate-400">
                Fill in the product parameters, images, and inventory stock details.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={onSubmit} className="p-6 overflow-y-auto bg-slate-100 space-y-6 flex-1">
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
                className="w-full border border-slate-700/90 rounded-xl px-4 py-2.5 text-sm text-black placeholder-slate-500 focus:outline-none"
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
                  className="w-full bg-white border border-slate-700/90 rounded-xl px-4 py-2.5 text-sm text-black focus:outline-none"
                >
                  {PRESET_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-white">
                      {cat}
                    </option>
                  ))}
                  <option value="Other" className="bg-black">
                    + Custom Category...
                  </option>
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
                  className="w-full bg-white border border-slate-700/90 rounded-xl px-4 py-2.5 text-sm text-black placeholder-slate-500 focus:outline-none"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-black">
              <input
                type="checkbox"
                checked={isTrending}
                onChange={(event) => setIsTrending(event.target.checked)}
                className="h-4 w-4 accent-indigo-600"
              />
              Mark as trending
            </label>

            {/* Color Variations */}
            <div>
              <label className="block text-xs font-medium text-black mb-1.5 flex items-center justify-between">
                <span>Available Colors</span>
                <span className="text-[11px] text-slate-400">
                  Type color & press Add or select preset
                </span>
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
                  className="flex-1 bg-white border border-slate-700/90 rounded-xl px-4 py-2 text-sm text-black placeholder-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => addColor(colorInput)}
                  className="px-4 py-2 bg-black hover:bg-slate-700 text-white border border-slate-700 rounded-xl text-xs font-medium transition"
                >
                  + Add
                </button>
              </div>

              {/* Active Selected Colors Tags */}
              {colors.length > 0 && (
                <div className="flex flex-wrap gap-2 p-3">
                  {colors.map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1.5 text-black px-3 py-1 text-xs font-medium"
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

            <div>
              <label className="block text-xs font-medium text-black mb-1.5">
                Available Sizes
              </label>
              <input
                type="text"
                placeholder="e.g. Small, Medium, Large"
                value={sizes}
                onChange={(event) => setSizes(event.target.value)}
                className="w-full bg-white border border-slate-700/90 rounded-xl px-4 py-2.5 text-sm text-black placeholder-slate-500 focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">
                Separate each size with a comma.
              </p>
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
                className="w-full bg-white border border-slate-700/90 rounded-xl px-4 py-2.5 text-sm text-black placeholder-slate-500"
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
                <label className="block text-xs font-medium text-black mb-1.5">
                  Base Price ($) <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="199.99"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full border border-slate-700/90 rounded-xl pl-8 pr-4 py-2.5 text-sm text-black placeholder-slate-500"
                  />
                </div>
              </div>

              {/* Discount Price */}
              <div>
                <label className="block text-xs font-medium text-black mb-1.5">
                  Discount / Sale Price ($)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="149.99 (Optional)"
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value)}
                    className="w-full border border-slate-700/90 rounded-xl pl-8 pr-4 py-2.5 text-sm text-black placeholder-slate-500"
                  />
                </div>
              </div>

              {/* Stock Quantity */}
              <div>
                <label className="block text-xs font-medium text-black mb-1.5">
                  Inventory Stock <span className="text-rose-400">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  placeholder="10"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full border border-slate-700/90 rounded-xl px-4 py-2.5 text-sm text-black placeholder-slate-500"
                />
              </div>
            </div>

            {/* Calculated Availability Badge Indicator */}
            <div className="p-3 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-indigo-400" /> Availability Status Preview:
              </span>

              {parseInt(stock) > 5 ? (
                <span className="text-emerald-300 border border-emerald-500/30 px-3 py-1 rounded-full font-bold">
                  ✓ In Stock ({stock} units)
                </span>
              ) : parseInt(stock) > 0 ? (
                <span className="text-amber-300 border border-amber-500/30 px-3 py-1 rounded-full font-bold">
                  ! Low Stock ({stock} units)
                </span>
              ) : (
                <span className="text-rose-300 border border-rose-500/30 px-3 py-1 rounded-full font-bold">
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
              <label className="block text-xs font-medium text-black mb-1.5">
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
                  className="flex-1 border border-slate-700/90 rounded-xl px-4 py-2 text-sm text-black placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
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
              <span className="text-[11px] text-black block mb-1.5">Quick Sample Images:</span>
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
                <span className="text-xs text-black font-medium">
                  Image Previews ({images.length}):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-950/50 rounded-xl border border-slate-800">
                  {images.map((imgUrl, index) => (
                    <div
                      key={index}
                      className="relative group aspect-square rounded-xl overflow-hidden border border-slate-700"
                    >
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
          <div className="flex items-center justify-end gap-3 pt-6  sticky bottom-0 py-3 z-20">
            <button
              type="button"
              onClick={onClose}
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
                  <Check className="w-4 h-4" /> {isEditing ? "Edit Product" : "Save Product"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
