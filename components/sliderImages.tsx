"use client";

import { useEffect, useState } from "react";

const collections = [
  {
    title: "Kashmiri Sozni Embroidery",
    description:
      "Kashmiri Sozni embroidery is a delicate and intricate hand-embroidery technique, known for its detailed floral, paisley, and nature-inspired motifs. Skilled artisans use fine needles to create these elegant designs, primarily on shawls, reflecting the rich cultural heritage of Kashmir.",
    image: "/images/kashmiri-sozni.jpg",
  },
  {
    title: "Kalamkari Shawls",
    description:
      "Kalamkari shawls feature beautiful hand-painted and block-printed patterns with vibrant colors and traditional artistic details.",
    image: "/images/kalamkari.jpg",
  },
  {
    title: "Pashmina Shawls",
    description:
      "Pashmina shawls are known for their softness, warmth, luxurious texture, and timeless elegance.",
    image: "/images/pashmina.jpg",
  },
];

export default function CollectionStory() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % collections.length);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <section className="block lg:hidden w-full overflow-hidden bg-white">

      {/* Slider */}
      <div
        className="flex transition-transform duration-700 ease-in-out"
        style={{
          transform: `translateX(-${current * 100}%)`,
        }}
      >
        {collections.map((item) => (
          <article
            key={item.title}
            className="min-w-full flex-shrink-0 px-5 py-8"
          >
            {/* Image */}
            <div className="w-full flex justify-center">
              <img
                src={item.image}
                alt={item.title}
                className="
                  w-full
                  max-w-[300px]
                  h-[330px]
                  object-cover
                "
              />
            </div>

            {/* Content */}
            <div className="text-center mt-6">

              <h2 className="text-xl text-gray-600 font-light">
                {item.title}
              </h2>

              <p className="
                mt-4
                text-sm
                leading-6
                text-gray-500
                max-w-[340px]
                mx-auto
              ">
                {item.description}
              </p>

              <button
                className="
                  mt-6
                  px-6
                  py-3
                  bg-gray-500
                  text-white
                  text-xs
                  rounded
                  hover:bg-gray-700
                  transition
                "
              >
                Shop Now
              </button>

            </div>
          </article>
        ))}
      </div>

      {/* Dots */}
      <div className="flex justify-center items-center gap-3 pb-6">
        {collections.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrent(index)}
            aria-label={`Go to slide ${index + 1}`}
            className={`
              w-2 h-2 rounded-full transition-all duration-300
              ${
                current === index
                  ? "bg-gray-700 scale-125"
                  : "bg-gray-300"
              }
            `}
          />
        ))}
      </div>

    </section>
  );
}