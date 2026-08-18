"use client";

import { useEffect, useState } from "react";

const images = [
  "/mobile/downloa.webp",
  "/mobile/download.webp",
  "/mobile/downloads.webp",
];

export default function MobileHero() {
  const [current, setCurrent] = useState(0);

  // Auto slide
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 4000);

    return () => clearInterval(interval);
  }, []); 

  return (
    <section className="block md:hidden relative w-full h-screen overflow-hidden">

      {/* HERO IMAGE */}
      <img
        src={images[current]}
        alt="Ladies shawl collection"
        className="
          absolute
          inset-0
          w-full
          h-full
          object-cover
          transition-opacity
          duration-700
        "
      />

      {/* OPTIONAL DARK OVERLAY */}
      <div className="absolute inset-0 bg-black/10" />


      {/* DOTS */}
      <div
        className="
          absolute
          bottom-6
          left-1/2
          -translate-x-1/2
          flex
          items-center
          gap-2
          z-10
        "
      >
        {images.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrent(index)}
            aria-label={`Go to slide ${index + 1}`}
            className={`
              h-2
              rounded-full
              transition-all
              duration-300
              ${
                current === index
                  ? "w-7 bg-white"
                  : "w-2 bg-white/50"
              }
            `}
          />
        ))}
      </div>

    </section>
  );
}