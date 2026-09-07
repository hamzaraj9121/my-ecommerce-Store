"use client";

import { useEffect, useState } from "react";

const collections = [
  {
    title: "Kalamkari Shawls",
    description:
      'Kalamkari shawls are exquisite pieces of textile artistry originating from India, renowned for their intricate designs and vibrant colors. The term "Kalamkari" derives from two Persian words, "kalam" meaning pen and "kari" meaning craftsmanship, reflecting the technique of hand-painting or block-printing intricate patterns on fabric.',
    image: "/banners/img7.jpg",
  },

  {
    title: "Pashmina Shawls",
    description:
      "Soft and luxurious Pashmina shawls are known for their exceptional warmth, elegance, and timeless appeal. Perfect for special occasions and winter evenings.",
    image: "/banners/img22.webp",
  },

  {
    title: "Embroidered Shawls",
    description:
      "Beautifully embroidered shawls combine traditional craftsmanship with contemporary fashion. Detailed patterns and delicate stitching create an elegant look.",
    image: "/banners/img66.webp",
  },

  {
    title: "Printed Shawls",
    description:
      "Our printed shawls feature beautiful floral and artistic patterns designed for everyday elegance and effortless styling.",
    image: "/banners/img4.webp",
  },
];

export default function DesktopUser() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const sections = document.querySelectorAll(
      "[data-collection-section]"
    );

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = Number(
              entry.target.getAttribute("data-index")
            );

            setActiveIndex(index);
          }
        });
      },
      {
        threshold: 0.5,
      }
    );

    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, []);

  return (
    <section className="w-full bg-white md:px-8 lg:px-12 xl:px-16">
  <div className="max-w-7xl mx-auto">

    <div className="flex flex-col lg:flex-row">

      {/* LEFT IMAGE */}
      <div className="lg:w-1/2 lg:sticky lg:top-0 lg:h-screen">
        <div className="relative w-md h-[55vh] lg:h-full overflow-hidden">

          {collections.map((item, index) => (
            <img
              key={item.image}
              src={item.image}
              alt={item.title}
              className={`
                absolute inset-0
                w-full h-full
                object-cover
                transition-opacity duration-700
                ${activeIndex === index ? "opacity-100" : "opacity-0"}
              `}
            />
          ))}

        </div>
      </div>

      {/* RIGHT CONTENT */}
      <div className="lg:w-1/2">

        {collections.map((item, index) => (
          <article
            key={item.title}
            data-collection-section
            data-index={index}
            className="
              min-h-screen
              flex items-center justify-center
              px-8 lg:px-12 xl:px-16
              py-20
            "
          >

            <div className="max-w-xl text-center">

              <p className="text-sm tracking-[0.3em] text-gray-500 uppercase mb-5">
                Collection {index + 1}
              </p>

              <h2 className="text-2xl lg:text-3xl xl:text-4xl text-gray-700 font-light mb-6">
                {item.title}
              </h2>

              <p className="text-base lg:text-lg xl:text-xl leading-8 text-gray-500">
                {item.description}
              </p>

             <button
  type="button"
  className="
    group
    relative
    overflow-hidden

    mt-8
    px-8 py-3

    rounded
    border
    border-gray-600

    bg-white
    text-white
  "
>
  {/* Gray background disappears LEFT → RIGHT */}
  <span
    className="
      absolute
      inset-0
      bg-gray-600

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
      text-white
      group-hover:text-gray-600
      transition-colors
      duration-500
    "
  >
    Shop Now
  </span>
</button>

            </div>

          </article>
        ))}

      </div>

    </div>

  </div>
</section>
  );
}