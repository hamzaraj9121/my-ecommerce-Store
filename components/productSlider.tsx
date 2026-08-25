"use client";

import { useEffect, useState } from "react";
import ProductInfo from "./productSliderC";

interface Product {
  id: number;
  title: string;
  video: string;
  image: string;
}

const products: Product[] = [
  {
    id: 1,
    video: "/ads/adsadvertise.mp4",
    title: "Sozni Shawl",
    image: "/products/img10.webp"
  },
  {
    id: 2,
    video: "/ads/adsforbox.mp4",
    title: "Kalamkari Shawl",
    image: "/products/img11.webp"
  },
  {
    id: 3,
    video: "/ads/adsframe.mp4",
    title: "Pashmina Shawl",
    image: "/products/img12.webp"
  },
  {
    id: 4,
    video: "/ads/ads4.mp4",
    title: "Embroidered Shawl",
    image: "/products/img13.webp"
  },
  {
    id: 5,
    video: "/ads/adsVideo.mp4",
    title: "Luxury Shawl",
    image: "/products/img14.webp"
  },
  {
    id: 6,
    video: "/ads/adsframe.mp4",
    title: "Winter Collection",
    image: "/products/img15.webp"
  },
];

export default function ProductSlider() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  // Close viewer with Escape
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedIndex(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Prevent background scrolling while viewer is open
  useEffect(() => {
    if (selectedIndex !== null) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedIndex]);

  return (
    <>
      <section className="w-full bg-white py-14 overflow-hidden">

        {/* Heading */}
        <div className="text-center mb-8 px-4">
          <p className="text-sm uppercase tracking-[4px] text-gray-500">
            Trending Collection
          </p>

          <h2 className="mt-2 text-2xl md:text-3xl text-gray-800">
            Explore Our Shawl Collection
          </h2>
        </div>


        {/* VIDEO CARDS */}
       {/* VIDEO PRODUCTS */}
<div
  className="
    grid
    grid-cols-2
    gap-3
    px-4

    md:flex
    md:gap-5
    md:overflow-x-auto
    md:overflow-y-hidden
    md:px-6

    snap-x
    snap-mandatory
    hide-scrollbar
  "
>
  {products.map((product, index) => (
    <div
      key={product.id}
      onClick={() => setSelectedIndex(index)}
      className="
        relative
        w-full
        h-[260px]
        overflow-hidden
        rounded-lg
        bg-gray-100
        cursor-pointer
        group

        md:flex-none
        md:w-[calc((100vw-120px)/5)]
        md:h-[360px]
        md:snap-start
      "
    >

      {/* VIDEO */}
      <video
        src={product.video}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        className="
          absolute
          inset-0
          w-full
          h-full
          object-cover
          transition-transform
          duration-500
          group-hover:scale-105
        "
      />

      {/* DARK OVERLAY */}
      <div
        className="
          absolute
          inset-0
          bg-black/10
          group-hover:bg-black/20
          transition
        "
      />

      {/* PRODUCT INFORMATION */}
      <ProductInfo
        product={product}
        onAddToCart={() => {
          console.log("Add to cart:", product.id);
        }}
      />

    </div>
  ))}
</div>
      

      </section>


      {/* FULL SCREEN VIDEO VIEWER */}
      {selectedIndex !== null && (
        <div className="fixed inset-0 z-[100] bg-black">

          {/* CLOSE BUTTON */}
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            aria-label="Close video viewer"
            className="
              fixed
              top-4
              right-4
              z-[110]
              w-10
              h-10
              rounded-full
              bg-white/20
              backdrop-blur-md
              text-white
              text-2xl
              flex
              items-center
              justify-center
              hover:bg-white/30
              transition
            "
          >
            ×
          </button>


          {/* MOBILE VIEWER
              Vertical bottom → top
          */}
          <div
            className="
              md:hidden
              h-screen
              w-full
              overflow-y-auto
              snap-y
              snap-mandatory
              hide-scrollbar
            "
          >
            {products.map((product) => (
             <div
  key={product.id}
  className="
    relative
    w-full
    h-screen
    flex-none
    snap-start
    snap-always
  "
>
  <video
    src={product.video}
    autoPlay
    muted
    loop
    playsInline
    controls
    className="
      w-full
      h-full
      object-cover
    "
  />

  {/* PRODUCT INFORMATION */}
  <ProductInfo
    product={product}
    onAddToCart={() => {
      console.log("Add to cart:", product.id);
    }}
  />
</div>
            ))}
          </div>


          {/* TABLET + LAPTOP VIEWER
              Horizontal left ↔ right
          */}
          <div
            className="
              hidden
              md:flex
              h-screen
              w-full
              overflow-x-auto
              overflow-y-hidden
              snap-x
              snap-mandatory
              hide-scrollbar
            "
          >
            {products.map((product) => (
              <div
  key={product.id}
  className="
    relative
    w-screen
    h-screen
    flex-none
    snap-center
    snap-always
  "
>
  <video
    src={product.video}
    autoPlay
    muted
    loop
    playsInline
    controls
    className="
      w-full
      h-full
      object-contain
      bg-black
    "
  />

  {/* PRODUCT INFORMATION */}
  <ProductInfo
    product={product}
    onAddToCart={() => {
      console.log("Add to cart:", product.id);
    }}
  />
</div>
            ))}
          </div>

        </div>
      )}
    </>
  );
}