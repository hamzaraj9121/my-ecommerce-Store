"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const images = [
  "/banners/banner1.jpg",
  "/banners/newBaner.jpg",
  "/banners/BannerSale.png",
  "/banners/banner4.jpg",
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
    <section className="relative w-full h-[530px] overflow-hidden">
      {images.map((image, index) => (
        <div
          key={index}
          className={`absolute inset-0 transition-opacity duration-700 ${
            current === index ? "opacity-100" : "opacity-0"
          }`}
        >
          <Image
            src={image}
            alt={`Banner ${index + 1}`}
            fill
            priority={index === 0}
            className="object-cover"
          />
        </div>
      ))}

      

     

      {/* Dots */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-3">
        {images.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrent(index)}
            className={`w-3 h-3 rounded-full transition-all ${
              current === index
                ? "bg-white w-8"
                : "bg-white/50"
            }`}
          />
        ))}
      </div>
    </section>
  );
}