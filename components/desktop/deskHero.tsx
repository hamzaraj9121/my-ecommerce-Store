"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const images = [
  "/banners/desktop/Clothix Heritage Craft Display.png",
  "/banners/desktop/CLOTHIX Winter Garden Fashion.png",
  "/banners/Pashmoda_Desktop_Banner.webp",
  "/banners/desktop/download.webp"
];

export default function HeroSlider() {
  const [current, setCurrent] = useState(0);

  // Auto Slide Every 3 Seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 8000);

    return () => clearInterval(interval);
  }, []);

 



  return (
   <section className="relative w-full overflow-hidden">
  <img
    src={images[current]}
    alt="Ladies shawl collection"
    className="w-full h-auto 
          block
          animate-hero-pullback"
  />

<button
  key={`button-${current}`}
  type="button"
  className="
    group
    absolute
    bottom-16
    left-1/2
    -translate-x-1/2  

    overflow-hidden
    px-10
    py-3

    border
    border-white
    bg-transparent
    text-black

    text-sm
    uppercase
    tracking-widest
    font-medium

    shadow-md
  "
>
  {/* White background that disappears LEFT → RIGHT */}
  <span
    className="
      absolute
      inset-0
      bg-white

      origin-right
      scale-x-100
      group-hover:scale-x-0

      transition-transform
      duration-500
      ease-in-out
    "
  />

  {/* Text */}
  <span
    className="
      relative
      z-10
      text-black
      group-hover:text-white
      transition-colors
      duration-500
    "
  >
    Shop Now
  </span>
</button>

  {/* Dots */}
  <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 sm:gap-3">
    {images.map((_, index) => (
      <button
        key={index}
        onClick={() => setCurrent(index)}
        aria-label={`Go to slide ${index + 1}`}
        className={`h-2.5 sm:h-3 rounded-full transition-all ${
          current === index
            ? "w-7 sm:w-8 bg-white"
            : "w-2.5 sm:w-3 bg-white/50"
        }`}
      />
    ))}
  </div>
</section>

  );
}