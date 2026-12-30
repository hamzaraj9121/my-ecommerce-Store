"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import ProductInfo from "./productSliderC";
import { addToCart, openCart } from "@/store/slices/cartslice";
import type { AppDispatch } from "@/store/store";

interface SliderProduct {
  id: string;
  name: string;
  slug: string;
  image: string;
  sizes: string[];
  colors: string[];
  stock: number;
  price: number;
}

interface SliderAd {
  id: string;
  title: string;
  videoUrl: string;
  posterUrl: string;
  product: SliderProduct;
}

function isSliderAd(value: unknown): value is SliderAd {
  if (typeof value !== "object" || value === null) return false;
  if (
    !("id" in value) ||
    typeof value.id !== "string" ||
    !("title" in value) ||
    typeof value.title !== "string" ||
    !("videoUrl" in value) ||
    typeof value.videoUrl !== "string" ||
    !("posterUrl" in value) ||
    typeof value.posterUrl !== "string" ||
    !("product" in value) ||
    typeof value.product !== "object" ||
    value.product === null
  ) {
    return false;
  }

  const product = value.product;
  return (
    "id" in product &&
    typeof product.id === "string" &&
    "name" in product &&
    typeof product.name === "string" &&
    "slug" in product &&
    typeof product.slug === "string" &&
    "image" in product &&
    typeof product.image === "string" &&
    "sizes" in product &&
    Array.isArray(product.sizes) &&
    "colors" in product &&
    Array.isArray(product.colors) &&
    "stock" in product &&
    typeof product.stock === "number" &&
    "price" in product &&
    typeof product.price === "number"
  );
}

function VisibleVideo({
  ad,
  controls = false,
  enabled = true,
  className,
}: {
  ad: SliderAd;
  controls?: boolean;
  enabled?: boolean;
  className: string;
}) {
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(
    null
  );

  useEffect(() => {
    if (!videoElement) return;
    if (!enabled) {
      videoElement.pause();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.2) {
          void videoElement.play().catch(() => undefined);
        } else {
          videoElement.pause();
        }
      },
      { threshold: [0, 0.2] }
    );
    observer.observe(videoElement);
    return () => {
      observer.disconnect();
      videoElement.pause();
    };
  }, [enabled, videoElement]);

  return (
    <video
      ref={setVideoElement}
      src={ad.videoUrl}
      poster={ad.posterUrl}
      muted
      loop
      playsInline
      controls={controls}
      preload="none"
      className={className}
    />
  );
}

export default function ProductSlider() {
  const [ads, setAds] = useState<SliderAd[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    let active = true;
    async function loadAds() {
      try {
        const response = await fetch("/api/ads", { cache: "no-store" });
        if (!response.ok) {
          throw new Error("The video ads could not be loaded.");
        }
        const data: unknown = await response.json();
        if (!Array.isArray(data) || !data.every(isSliderAd)) {
          throw new Error("The video ads response was invalid.");
        }
        if (active) setAds(data);
      } catch (error) {
        console.error("Could not load storefront video ads:", error);
        if (active) setAds([]);
      }
    }

    void loadAds();
    return () => {
      active = false;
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

  const closeViewer = useCallback(() => setSelectedIndex(null), []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeViewer();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeViewer]);

  function goNext() {
    if (selectedIndex === null || ads.length === 0) return;
    setSelectedIndex((selectedIndex + 1) % ads.length);
  }

  function goPrevious() {
    if (selectedIndex === null || ads.length === 0) return;
    setSelectedIndex((selectedIndex - 1 + ads.length) % ads.length);
  }

  function handleAddToCart(ad: SliderAd) {
    const product = ad.product;
    if (product.sizes.length > 0 || product.colors.length > 0) {
      closeViewer();
      router.push(`/products/${encodeURIComponent(product.slug)}`);
      return;
    }
    if (product.stock < 1) return;

    dispatch(
      addToCart({
        productId: product.id,
        name: product.name,
        slug: product.slug,
        image: product.image,
        price: product.price,
        quantity: 1,
        size: "Free Size",
        color: "Default",
        maxQuantity: product.stock,
      })
    );
    dispatch(openCart());
  }

  if (ads.length === 0) return null;

  const previousIndex =
    selectedIndex === null
      ? 0
      : (selectedIndex - 1 + ads.length) % ads.length;
  const nextIndex =
    selectedIndex === null ? 0 : (selectedIndex + 1) % ads.length;
  const mobileAds = [
    ...ads.slice(selectedIndex ?? 0),
    ...ads.slice(0, selectedIndex ?? 0),
  ];

  return (
    <>
      <section className="w-full overflow-hidden bg-white py-14">
        <div className="mb-8 px-4 text-center">
          <p className="text-sm uppercase tracking-[4px] text-gray-500">
            Trending Collection
          </p>
          <h2 className="mt-2 text-2xl text-gray-800 md:text-3xl">
            Explore Our Shawl Collection
          </h2>
        </div>

        <div
          className="grid snap-x snap-mandatory grid-cols-2 gap-3 px-4 hide-scrollbar md:flex md:gap-5 md:overflow-x-auto md:overflow-y-hidden md:px-6"
        >
          {ads.map((ad, index) => (
            <div
              key={ad.id}
              onClick={() => setSelectedIndex(index)}
              className="group relative h-[260px] w-full cursor-pointer snap-start overflow-hidden rounded-lg bg-gray-100 md:h-[360px] md:w-[calc((100vw-120px)/5)] md:flex-none"
            >
              <VisibleVideo
                ad={ad}
                enabled={selectedIndex === null}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/10 transition group-hover:bg-black/20" />
              <ProductInfo
                adTitle={ad.title}
                product={ad.product}
                onAddToCart={() => handleAddToCart(ad)}
              />
            </div>
          ))}
        </div>
      </section>

      {selectedIndex !== null && ads[selectedIndex] && (
        <div className="fixed inset-0 z-[100] bg-black">
          <button
            type="button"
            onClick={closeViewer}
            aria-label="Close video viewer"
            className="fixed right-4 top-4 z-[130] flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-2xl text-white backdrop-blur-md transition hover:bg-white/30"
          >
            ×
          </button>

          <div className="hide-scrollbar h-screen w-full snap-y snap-mandatory overflow-y-auto md:hidden">
            {mobileAds.map((ad) => (
              <div
                key={ad.id}
                className="relative flex h-screen w-full snap-start snap-always"
              >
                <VisibleVideo
                  ad={ad}
                  controls
                  className="h-full w-full object-cover"
                />
                <ProductInfo
                  adTitle={ad.title}
                  product={ad.product}
                  onAddToCart={() => handleAddToCart(ad)}
                />
              </div>
            ))}
          </div>

          <div className="relative hidden h-screen w-full items-center justify-center overflow-hidden md:flex">
            <button
              type="button"
              onClick={goPrevious}
              aria-label="Previous video"
              className="absolute left-8 top-1/2 z-[120] flex h-16 w-16 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-4xl text-white backdrop-blur-md transition hover:bg-white/20"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next video"
              className="absolute right-8 top-1/2 z-[120] flex h-16 w-16 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-4xl text-white backdrop-blur-md transition hover:bg-white/20"
            >
              ›
            </button>

            {ads.length > 1 && (
              <div className="absolute left-[15%] h-[55vh] w-[18vw] max-w-[320px] scale-90 overflow-hidden rounded-2xl bg-black opacity-70 transition-all duration-500 ease-out">
              <VisibleVideo
                ad={ads[previousIndex]}
                className="h-full w-full object-cover"
              />
              </div>
            )}
            <div className="relative z-20 h-[85vh] w-[30vw] max-w-[510px] overflow-hidden rounded-2xl bg-black shadow-2xl">
              <VisibleVideo
                ad={ads[selectedIndex]}
                controls
                className="h-full w-full bg-black object-contain"
              />
              <ProductInfo
                adTitle={ads[selectedIndex].title}
                product={ads[selectedIndex].product}
                onAddToCart={() => handleAddToCart(ads[selectedIndex])}
              />
            </div>
            {ads.length > 1 && (
              <div className="absolute right-[15%] h-[55vh] w-[18vw] max-w-[320px] scale-90 overflow-hidden rounded-2xl bg-black opacity-70 transition-all duration-500 ease-out">
              <VisibleVideo
                ad={ads[nextIndex]}
                className="h-full w-full object-cover"
              />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
