"use client";

import { useState } from "react";
import Link from "next/link";
import { useDispatch } from "react-redux";
import { addToCart, openCart } from "@/store/slices/cartslice";
import type { AppDispatch } from "@/store/store";

interface ProductType {
  _id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  brand: string;
  price: number;
  discountPrice: number | null;
  images: string[];
  sizes: string[];
  colors: string[];
  fabric: string;
  stock: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isTrending: boolean;
}

interface ProductGalleryProps {
  product: ProductType;
}

export default function ProductGallery({
  product,
}: ProductGalleryProps) {
  const [selectedImage, setSelectedImage] = useState(0);
  const availableColors = product.colors?.length ? product.colors : ["Default"];
  const availableSizes = product.sizes?.length ? product.sizes : ["Free Size"];
  const stock = typeof product.stock === "number" ? product.stock : 1;
  const [selectedColor, setSelectedColor] = useState(availableColors[0]);
  const [selectedSize, setSelectedSize] = useState(availableSizes[0]);
  const [quantity, setQuantity] = useState(1);
  const [cartMessage, setCartMessage] = useState("");
  const dispatch = useDispatch<AppDispatch>();

  const images = product.images || [];

  const nextImage = () => {
    setSelectedImage((current) =>
      current === images.length - 1 ? 0 : current + 1
    );
  };

  const previousImage = () => {
    setSelectedImage((current) =>
      current === 0 ? images.length - 1 : current - 1
    );
  };

  const handleAddToCart = () => {
    if (!product._id || stock < 1) return;

    dispatch(addToCart({
      productId: String(product._id),
      name: product.name,
      slug: product.slug,
      image: product.images[0] ?? "",
      price: product.discountPrice ?? product.price,
      quantity,
      size: selectedSize,
      color: selectedColor,
      maxQuantity: stock,
    }));
    dispatch(openCart());
    setCartMessage("Added to cart");
  };

  return (
    <>
      <div className="mx-auto max-w-[1500px] px-4 pb-32 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-10">
        {/* Breadcrumb */}
        <div className="mb-6 hidden text-sm text-gray-500 lg:block">
          <span>Home</span>
          <span className="mx-3">/</span>
          <span className="text-gray-900">{product.name}</span>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(400px,0.9fr)] lg:gap-14">
          {/* ================================================= */}
          {/* IMAGE SECTION */}
          {/* ================================================= */}
          <div className="min-w-0">
            {/* ================= MOBILE ================= */}
            <div className="lg:hidden">
              <div className="relative overflow-hidden rounded-sm bg-[#f6eee8]">
                <div
                  className="flex transition-transform duration-500 ease-out"
                  style={{
                    transform: `translateX(-${selectedImage * 100}%)`,
                  }}
                >
                  {images.map((image, index) => (
                    <div
                      key={index}
                      className="min-w-full"
                    >
                      <img
                        src={image}
                        alt={`${product.name} ${index + 1}`}
                        className="aspect-[4/5] w-full object-cover"
                      />
                    </div>
                  ))}
                </div>

                {/* Previous */}
                <button
                  onClick={previousImage}
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow-sm transition hover:bg-white"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>

                {/* Next */}
                <button
                  onClick={nextImage}
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow-sm transition hover:bg-white"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>

                {/* Image counter */}
                <div className="absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
                  {selectedImage + 1} / {images.length}
                </div>
              </div>

              {/* Mobile dots */}
              <div className="mt-4 flex justify-center gap-2">
                {images.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    aria-label={`Go to image ${index + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      selectedImage === index
                        ? "w-7 bg-black"
                        : "w-1.5 bg-gray-300"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* ================= DESKTOP ================= */}
            <div className="hidden lg:grid lg:grid-cols-[84px_minmax(0,1fr)] lg:gap-5">
              {/* Thumbnails */}
              <div className="flex flex-col gap-5">
                {images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`overflow-hidden border bg-gray-50 transition ${
                      selectedImage === index
                        ? "border-black"
                        : "border-transparent hover:border-gray-300"
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} thumbnail ${index + 1}`}
                      className="aspect-[3/4] w-full object-cover"
                    />
                  </button>
                ))}
              </div>

              {/* Main image */}
              <div className="relative overflow-hidden bg-[#f6eee8]">
                <div
                  className="flex transition-transform duration-500 ease-out"
                  style={{
                    transform: `translateX(-${selectedImage * 100}%)`,
                  }}
                >
                  {images.map((image, index) => (
                    <div
                      key={index}
                      className="min-w-full"
                    >
                      <img
                        src={image}
                        alt={`${product.name} ${index + 1}`}
                        className="aspect-[4/5] w-full object-cover"
                      />
                    </div>
                  ))}
                </div>

                {/* Desktop arrows */}
                <button
                  onClick={previousImage}
                  aria-label="Previous image"
                  className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-900 opacity-0 shadow-sm transition hover:bg-white group-hover:opacity-100"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>

                <button
                  onClick={nextImage}
                  aria-label="Next image"
                  className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow-sm transition hover:bg-white"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* ================================================= */}
          {/* PRODUCT INFORMATION */}
          {/* ================================================= */}
          <div className="lg:sticky lg:top-10 lg:h-fit">
            {/* Brand */}
            <p className="text-sm font-medium uppercase tracking-[0.25em] text-green-700">
              {product.brand}
            </p>

            {/* Breadcrumb mobile */}
            <div className="mt-4 text-sm text-gray-500 lg:hidden">
              Home
              <span className="mx-2">/</span>
              {product.name}
            </div>

            {/* Product name */}
            <h1 className="mt-4 text-2xl font-normal tracking-wide text-gray-900 sm:text-3xl lg:text-[34px]">
              {product.name}
            </h1>

            {/* Price */}
            <div className="mt-5 flex items-center gap-3">
              {product.discountPrice ? (
                <>
                  <span className="text-xl text-gray-900 sm:text-2xl">
                    Rs.{" "}
                    {product.discountPrice.toLocaleString()}
                  </span>

                  <span className="text-base text-gray-400 line-through">
                    Rs. {product.price.toLocaleString()}
                  </span>
                </>
              ) : (
                <span className="text-xl text-gray-700 sm:text-2xl">
                  Rs. {product.price.toLocaleString()}
                </span>
              )}
            </div>

            {/* Size Chart */}
            <button className="mt-8 flex items-center gap-2 text-base font-semibold underline underline-offset-4">
              <svg
                width="25"
                height="25"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <path d="M3 7h18v10H3z" />
                <path d="M7 7v3M10 7v2M13 7v3M16 7v2" />
              </svg>

              Size Chart
            </button>

            {/* Made to order message */}
            <div className="mt-5 border-l-4 border-gray-500 bg-gray-100 px-4 py-4 text-sm leading-6 text-gray-700">
              As this product is Made To Order, the dispatch time
              for given sizes will be 2-3 days in addition to the
              shipping time shown at checkout. For custom sizes,
              the dispatch time will be 4-5 days from the day you
              provide your custom size.
            </div>

            {/* Colors */}
            {availableColors.length > 0 && (
              <div className="mt-8">
                <h2 className="text-lg font-semibold">
                  Available Colors
                </h2>

                <div className="mt-4 flex flex-wrap gap-3">
                  {availableColors.map((color) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`rounded-full border px-4 py-2 text-sm transition hover:border-black ${selectedColor === color ? "border-black bg-black text-white" : "border-gray-300"}`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes */}
            {availableSizes.length > 0 && (
              <div className="mt-8">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">
                    Select Size
                  </h2>

                  <button className="text-sm underline">
                    Size Guide
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {availableSizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`border py-3 text-sm transition hover:border-black ${selectedSize === size ? "border-black bg-black text-white" : "border-gray-300"}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Fabric */}
            {product.fabric && (
              <div className="mt-8 border-t border-gray-200 pt-6">
                <p className="text-sm text-gray-600">
                  <span className="font-semibold text-gray-900">
                    Fabric:
                  </span>{" "}
                  {product.fabric}
                </p>
              </div>
            )}

            {/* Description */}
            <div className="mt-6 border-t border-gray-200 pt-6">
              <h2 className="text-lg font-semibold">
                Description
              </h2>

              <p className="mt-3 text-sm leading-7 text-gray-600">
                {product.description}
              </p>
            </div>

            <div className="mt-8 flex items-center gap-4">
              <span className="text-sm font-semibold">Quantity</span>
              <div className="flex items-center border border-gray-300">
                <button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} className="px-4 py-2 text-lg" aria-label="Decrease quantity">-</button>
                <span className="min-w-10 text-center text-sm">{quantity}</span>
                <button type="button" onClick={() => setQuantity((current) => Math.min(product.stock, current + 1))} className="px-4 py-2 text-lg" aria-label="Increase quantity" disabled={quantity >= product.stock}>+</button>
              </div>
              {product.stock > 0 && <span className="text-sm text-gray-500">{product.stock} available</span>}
            </div>

            {cartMessage && <p className="mt-3 text-sm font-medium text-green-700" role="status">{cartMessage}</p>}

            {/* Desktop cart */}
            <button
              onClick={handleAddToCart}
              disabled={product.stock === 0}
              className="mt-8 hidden w-full bg-black px-6 py-4 text-sm font-medium uppercase tracking-wider text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400 lg:block"
            >
              {product.stock > 0
                ? "Add to Cart"
                : "Out of Stock"}
            </button>
            <Link
              href="/return-policy"
              className="mt-5 inline-flex text-sm text-gray-600 underline underline-offset-4 transition hover:text-black"
            >
              Read our return and exchange policy
            </Link>
          </div>
        </div>
      </div>

      {/* ===================================================== */}
      {/* MOBILE STICKY ADD TO CART */}
      {/* ===================================================== */}
      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white p-3 shadow-[0_-4px_15px_rgba(0,0,0,0.08)] lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-gray-900">
              {product.name}
            </p>

            <p className="mt-1 text-sm font-medium">
              Rs.{" "}
              {(product.discountPrice || product.price).toLocaleString()}
            </p>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            className="min-w-[150px] rounded-sm bg-black px-5 py-3.5 text-sm font-medium uppercase tracking-wide text-white transition hover:bg-gray-800 disabled:bg-gray-400"
          >
            {product.stock > 0
              ? "Add to Cart"
              : "Out of Stock"}
          </button>
        </div>
      </div>
    </>
  );
}