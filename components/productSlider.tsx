"use client";

import { useEffect, useState } from "react";
import ProductInfo from "./productSliderC";

// Product type
interface Product {
  id: number;
  title: string;
  video: string;
  image: string;
}

// Products MUST be declared before ProductSlider uses them
const products: Product[] = [
  {
    id: 1,
    title: "Pashmoda Women Zarvash Zari",
    video: "/ads/adsadvertise.mp4",
    image: "/banners/Pashmoda3.webp",
  },
  { 
    id: 2,
    title: "Pashmoda Premium Shawl",
    video: "/ads/adsforbox.mp4",
    image: "/products/best-seller-shawl-2.jpg",
  },
  {
    id: 3,
    title: "Pashmoda Embroidered Shawl",
    video: "/ads/adsVideo.mp4",
    image: "/banners/img7.jpg",
  },
  {
    id: 4,
    title: "Pashmoda Luxury Shawl",
    video: "/ads/adsVideo.mp4",
    image: "/banners/img10.webp",
  },
  {
    id: 5,
    title: "Pashmoda Winter Collection",
    video: "/ads/videoFrame.mp4",
    image: "/products/best-seller-shawl-2.jpg",
  },
];

export default function ProductSlider() {


  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);



  const previousIndex =
    selectedIndex !== null
      ? (selectedIndex - 1 + products.length) % products.length
      : 0;

  const nextIndex =
    selectedIndex !== null
      ? (selectedIndex + 1) % products.length
      : 0;

  

  const goNext = () => {
    if (selectedIndex === null) return;

    setSelectedIndex(
      (selectedIndex + 1) % products.length
    );
  };

  const goPrevious = () => {
    if (selectedIndex === null) return;

    setSelectedIndex(
      (selectedIndex - 1 + products.length) %
        products.length
    );
  };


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

        {/* HEADING */}
        <div className="text-center mb-8 px-4">
          <p className="text-sm uppercase tracking-[4px] text-gray-500">
            Trending Collection
          </p>

          <h2 className="mt-2 text-2xl md:text-3xl text-gray-800">
            Explore Our Shawl Collection
          </h2>
        </div>

        {/* PRODUCTS */}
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

              {/* OVERLAY */}
              <div
                className="
                  absolute
                  inset-0
                  bg-black/10
                  group-hover:bg-black/20
                  transition
                "
              />

              {/* PRODUCT INFO */}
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

      {/* ======================================
          FULLSCREEN VIEWER
      ====================================== */}

      {selectedIndex !== null && (
        <div className="fixed inset-0 z-[100] bg-black">

          {/* CLOSE */}
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            aria-label="Close video viewer"
            className="
              fixed
              top-4
              right-4
              z-[130]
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

          {/* ==================================
              MOBILE
          ================================== */}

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

                <ProductInfo
                  product={product}
                  onAddToCart={() => {
                    console.log(
                      "Add to cart:",
                      product.id
                    );
                  }}
                />
              </div>
            ))}
          </div>

          {/* ==================================
              DESKTOP / TABLET
          ================================== */}

          <div
            className="
              hidden
              md:flex
              relative
              h-screen
              w-full
              items-center
              justify-center
              overflow-hidden
            "
          >

            {/* LEFT ARROW */}
            <button
              type="button"
              onClick={goPrevious}
              aria-label="Previous video"
              className="
                absolute
                left-8
                top-1/2
                -translate-y-1/2
                z-[120]
                w-16
                h-16
                rounded-full
                bg-white/10
                backdrop-blur-md
                text-white
                text-4xl
                flex
                items-center
                justify-center
                hover:bg-white/20
                transition
              "
            >
              ‹
            </button>

            {/* RIGHT ARROW */}
            <button
              type="button"
              onClick={goNext}
              aria-label="Next video"
              className="
                absolute
                right-8
                top-1/2
                -translate-y-1/2
                z-[120]
                w-16
                h-16
                rounded-full
                bg-white/10
                backdrop-blur-md
                text-white
                text-4xl
                flex
                items-center
                justify-center
                hover:bg-white/20
                transition
              "
            >
              ›
            </button>

            {/* ==================================
                LEFT VIDEO
            ================================== */}

            <div
              className="
                absolute
                left-[15%]
                w-[18vw]
                max-w-[320px]
                h-[55vh]
                rounded-2xl
                overflow-hidden
                bg-black
                opacity-70
                scale-90
                transition-all
                duration-500
                ease-out
              "
            >
              <video
                key={products[previousIndex].id}
                src={products[previousIndex].video}
                autoPlay
                muted
                loop
                playsInline
                className="w-full h-full object-cover"
              />
            </div>

            {/* ==================================
                CENTER VIDEO
            ================================== */}

            <div
              className="
                relative
                z-20
                w-[30vw]
                max-w-[510px]
                h-[85vh]
                rounded-2xl
                overflow-hidden
                bg-black
                shadow-2xl
              "
            >
              <video
                key={products[selectedIndex].id}
                src={products[selectedIndex].video}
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

              <ProductInfo
                product={products[selectedIndex]}
                onAddToCart={() => {
                  console.log(
                    "Add to cart:",
                    products[selectedIndex].id
                  );
                }}
              />
            </div>

            {/* ==================================
                RIGHT VIDEO
            ================================== */}

            <div
              className="
                absolute
                right-[15%]
                w-[18vw]
                max-w-[320px]
                h-[55vh]
                rounded-2xl
                overflow-hidden
                bg-black
                opacity-70
                scale-90
                transition-all
                duration-500
                ease-out
              "
            >
              <video
                key={products[nextIndex].id}
                src={products[nextIndex].video}
                autoPlay
                muted
                loop
                playsInline
                className="w-full h-full object-cover"
              />
            </div>

          </div>
        </div>
      )}
    </>
  );
}