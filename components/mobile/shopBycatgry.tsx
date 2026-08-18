"use client";

import Image from "next/image";

const categories = [
  {
    title: "SHAWLS",
    image: "/banners/img55.webp",
    button: "View products",
  },
  {
    title: "STOLES",
    image: "/banners/img66.webp",
    button: "View products",
  },
  {
    title: "Couple Gift Sets",
    image: "/banners/img44.webp",
    button: "Explore",
  },
  {
    title: "Kalamkari Embroidery",
    image: "/banners/men2.webp",
    button: "Explore",
  },
  {
    title: "Sozni Embroidery",
    image: "/banners/men4.webp",
    button: "Explore",
  },
];

export default function ShopByCategoryMobile() {
  return (
    <section className="w-full bg-[#f8f8f8] py-12">

      {/* HEADING */}
      <div className="text-center mb-8 px-5">
        <h2 className="text-3xl font-light text-gray-800">
          Shop By Category
        </h2>
      </div>

      {/* 2 COLUMN GRID */}
      <div className="grid grid-cols-2 gap-4 px-4">

        {categories.map((category) => (
          <div
            key={category.title}
            className="
              group
              relative
              h-[240px]
              overflow-hidden
              
            "
          >

            {/* IMAGE */}
            <Image
              src={category.image}
              alt={category.title}
              fill
              className="
                object-cover
                transition-transform
                duration-500
                group-hover:scale-105
              "
            />

            {/* OVERLAY */}
            <div className="absolute inset-0 bg-black/30" />

            {/* CONTENT */}
            <div
              className="
                absolute
                inset-0
                flex
                flex-col
                items-center
                justify-center
                text-center
                px-3
              "
            >

              <h3
                className="
                  text-white
                  text-lg
                  font-light
                  tracking-wide
                  drop-shadow-md
                "
              >
                {category.title}
              </h3>

              <button
                className="
                  mt-4
                  bg-white
                  text-gray-800
                  px-4
                  py-2.5
                  rounded
                  text-sm
                  hover:bg-gray-100
                  active:scale-95
                  transition
                "
              >
                {category.button}
              </button>

            </div>

          </div>
        ))}

      </div>

    </section>
  );
}