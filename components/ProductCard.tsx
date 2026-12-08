"use client";

import { useDispatch } from "react-redux";
import { addToCart, openCart } from "@/store/slices/cartslice";
import { ShoppingBag, X } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";


export interface ProductCardProduct {
  _id: string;
  slug: string;
  name: string;
  price: number;
  description: string;
  stock?: number;
  colors?: string[];
  sizes?: string[];
  discountPrice?: number | null;
  images: string[];
}

export default function ProductCard({
  product,
  layout = "carousel",
}: {
  product: ProductCardProduct;
  layout?: "carousel" | "grid";
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const image = product.images[0] || "/products/shawl.jpg";
  const discountPrice = product.discountPrice ?? null;
  const displayPrice = discountPrice ?? product.price;

  const dispatch = useDispatch();
const stock = product.stock ?? 0;

const handleAddToCart = () => {
  if (stock < 1) return;
  dispatch(addToCart({
    productId: product._id,
    name: product.name,
    slug: product.slug,
    image,
    price: displayPrice,
    quantity: 1,
    size: product.sizes?.[0] ?? "Free Size",
    color: product.colors?.[0] ?? "Default",
    maxQuantity: stock,
  }));
  setIsModalOpen(false);
  dispatch(openCart());
};

  useEffect(() => {
    if (!isModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsModalOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen]);

  return (
    <>
      <div
        className={`group overflow-hidden ${
          layout === "grid" ? "w-full min-w-0" : "min-w-[260px]"
        }`}
      >
        <div
          className={`relative overflow-hidden ${
            layout === "grid" ? "aspect-[3/4]" : "h-96"
          }`}
        >
          <Link
            href={`/products/${product.slug}`}
            aria-label={`View ${product.name}`}
            className="absolute inset-0 block"
          >
            <Image
              src={image}
              alt={product.name}
              fill
              sizes={
                layout === "grid"
                  ? "(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
                  : "260px"
              }
              unoptimized={image.startsWith("http")}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[0.97]"
            />
          </Link>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-4 opacity-0 transition duration-300 md:group-hover:opacity-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="pointer-events-auto inline-flex items-center justify-center  bg-amber-400 px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-slate-950 shadow-lg shadow-amber-400/20 transition hover:bg-amber-300"
            >
              Quick view
            </button>
          </div>
        </div>

        <div className="px-5 pb-5 pt-4">
          <h3 className="text-md font-sans tracking-tight text-slate-900">
            <Link href={`/products/${product.slug}`}>{product.name}</Link>
          </h3>
          <p className="mt-1 h-5 max-w-[200px] overflow-hidden text-sm leading-5 text-gray-500 line-clamp-2">{product.description}</p>
          <div className="mt-2 flex flex-col gap-1">
            {discountPrice !== null ? (
              <span className="text-sm font-sans text-slate-400 line-through">
                {product.price}
              </span>
            ) : null}
            <span className="text-1xl font-bold font-sans text-black">
              {displayPrice}
            </span>
            
          </div>

      <button
  type="button"
  className="
    group/cart
    relative
    mt-5
    w-full
    overflow-hidden
    border
    border-black
    bg-black
    px-5
    py-3
    text-sm
    font-semibold
    uppercase
    tracking-[0.15em]
    text-white
    cursor-pointer
  "
 onClick={handleAddToCart}
disabled={stock < 1}
>
  <span
    className="
      absolute
      inset-0
      pointer-events-none
      origin-left
      scale-x-0
      bg-white
      transition-transform
      duration-500
      ease-in-out
      group-hover/cart:scale-x-100
    "
  />

  <span
    className="
      relative
      z-10
      flex
      items-center
      justify-center
      transition-colors
      duration-500
      group-hover/cart:text-black
    "
  >
    Add to Cart
  </span>
</button>
        </div>
      </div>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-5xl overflow-hidden  bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative h-72 w-full">
              <Image
                src={image}
                alt={product.name}
                fill
                sizes="(max-width: 768px) 100vw, 1024px"
                unoptimized={image.startsWith("http")}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>

            <div className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.3em] text-gray-500">
                    Premium Collection
                  </p>
                  <h3 className="mt-2 text-2xl font-bold text-gray-900">{product.name}</h3>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
disabled={stock < 1}
                  className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
                  aria-label="Close product preview"
                >
                  <X size={18} />
                </button>
              </div>

              <p className="mt-4 text-sm leading-6 text-gray-600">{product.description}</p>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-gray-500">Price</p>
                  {discountPrice !== null && (
                    <p className="text-sm text-gray-500 line-through">
                      {product.price}
                    </p>
                  )}
                  <p className="text-2xl font-bold text-gray-900">
                    {displayPrice}
                  </p>
                </div>

              <button
  type="button"
  className="
    inline-flex 
    items-center 
    gap-2 
    rounded-full 
    bg-gray-900 
    px-5 
    py-3 
    text-sm 
    font-semibold 
    text-white 
    relative
    overflow-hidden
    cursor-pointer
    group
  "
>
  {/* White overlay that slides from left to right */}
  <span 
    className="
      absolute
      inset-0
      pointer-events-none
      bg-white
      transition-transform
      duration-500
      ease-in-out
      origin-left
      scale-x-0
      group-hover:scale-x-100
      rounded-full
    "
  />
  
  {/* Content - stays on top */}
  <span className="relative z-10 flex items-center gap-2 transition-colors duration-500 group-hover:text-black">
    <ShoppingBag size={16} />
    Add to Cart
  </span>
</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}