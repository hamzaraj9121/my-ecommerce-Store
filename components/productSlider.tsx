"use client";

import { useRef } from "react";


interface Product {
  id: number;
  title: string;
  video: string;
}

const products: Product[] = [
  {
    id: 1,
    video: "/ads/adsadvertise.mp4",
    title: "Sozni Shawl",
  },
  {
    id: 2,
    video: "/ads/adsforbox.mp4",
    title: "Kalamkari Shawl",
  },
  {
    id: 3,
    video: "/ads/adsframe.mp4",
    title: "Pashmina Shawl",
  },
  {
    id: 4,
    video: "/ads/ads4.mp4",
    title: "Embroidered Shawl",
  },
  {
    id: 5,
    video: "/ads/adsVideo.mp4",
    title: "Luxury Shawl",
  },
  {
    id: 6,
    video: "/ads/adsframe.mp4",
    title: "Winter Collection",
  },
];

export default function ProductSlider() {
 

  return (
    <section className=" overflow-hidden bg-[#f5f5f5]">

      {/* HEADING */}
      <div className="text-center mb-8 px-4">

       

       

      </div>


      {/* SLIDER */}
    <div
  className="
    flex
    gap-3
    md:gap-5
    overflow-x-auto
    overflow-y-hidden
    px-4
    md:px-6
    cursor-grab
    active:cursor-grabbing
    select-none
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
              flex-none

              w-[calc((100vw-28px)/2)]
              md:w-[calc((100vw-120px)/5)]

              h-[260px]
              md:h-[360px]

              overflow-hidden
            
              snap-start
              group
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
             
                transition-all
                duration-300
              "
            />


            {/* PRODUCT NAME */}
            <div
              className="
                absolute
                bottom-0
                left-0
                right-0
                p-4
                bg-gradient-to-t
                from-black/60
                to-transparent
              "
            >

              <p className="text-white text-sm md:text-base">
                {product.title}
              </p>

            </div>

          </div>

        ))}

      </div>
      {/* INFORMATION SLIDER */}
<div className="w-full overflow-hidden bg-[#f5f5f5] border-y border-gray-200 mt-12">

  <div className="flex w-max animate-info-marquee">

    {/* First set */}
    <div className="flex items-center">

      <div className="px-10 py-4 text-sm md:text-base tracking-wide text-gray-700 whitespace-nowrap">
        INDIA
      </div>

      <div className="px-10 py-4 text-sm md:text-base tracking-wide text-gray-700 whitespace-nowrap">
        HANDCRAFTED IN INDIA
      </div>

      <div className="px-10 py-4 text-sm md:text-base tracking-wide text-gray-700 whitespace-nowrap">
        PREMIUM QUALITY
      </div>

      <div className="px-10 py-4 text-sm md:text-base tracking-wide text-gray-700 whitespace-nowrap">
        HANDMADE WITH LOVE
      </div>

      <div className="px-10 py-4 text-sm md:text-base tracking-wide text-gray-700 whitespace-nowrap">
        LUXURY SHAWLS
      </div>

    </div>


    {/* Duplicate set for continuous scrolling */}
    <div className="flex items-center">

      <div className="px-10 py-4 text-sm md:text-base tracking-wide text-gray-700 whitespace-nowrap">
        INDIA
      </div>

      <div className="px-10 py-4 text-sm md:text-base tracking-wide text-gray-700 whitespace-nowrap">
        HANDCRAFTED IN INDIA
      </div>

      <div className="px-10 py-4 text-sm md:text-base tracking-wide text-gray-700 whitespace-nowrap">
        PREMIUM QUALITY
      </div>

      <div className="px-10 py-4 text-sm md:text-base tracking-wide text-gray-700 whitespace-nowrap">
        HANDMADE WITH LOVE
      </div>

      <div className="px-10 py-4 text-sm md:text-base tracking-wide text-gray-700 whitespace-nowrap">
        LUXURY SHAWLS
      </div>

    </div>

  </div>

</div>

    </section>
  );
}