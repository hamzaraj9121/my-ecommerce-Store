"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const testimonials = [
  {
    name: "Amrita Mishra",
    image: "/banners/men6.webp",
    rating: 5,
    message:
      "Gifted this to my mom last year. The shawl is beautiful and light weight. Happy for the purchase !!",
  },
  {
    name: "Azhar Rabbani",
    image: "/banners/img3.webp",
    rating: 5,
    message:
      "The quality of the shawl was amazing. The design was beautiful and the delivery was very smooth.",
  },
  {
    name: "Japjit",
    image: "/banners/img4.webp",
    rating: 5,
    message:
      "Absolutely loved the shawl. The fabric feels premium and the embroidery is beautiful.",
  },
];

export default function CustomerTestimonials() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) =>
        prev === testimonials.length - 1 ? 0 : prev + 1
      );
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  const activeTestimonial = testimonials[activeIndex];

  return (
    <section className="w-full bg-white py-20 lg:py-28">

      <div className="max-w-6xl mx-auto px-8">

        {/* HEADING */}
        <div className="text-center ">

          <h2 className="text-3xl mb-4 lg:text-3xl font-light text-gray-900">
            What Our Customers Have To Say
          </h2>

        </div>


       
      {/* ACTIVE TESTIMONIAL */}
<div
  key={activeIndex}
  className="text-center testimonial-up"
>

  {/* STARS */}
  <div className="flex justify-center gap-3 mb-7">
    {[...Array(activeTestimonial.rating)].map((_, index) => (
      <span
        key={index}
        className="text-2xl text-yellow-500"
      >
        ★
      </span>
    ))}
  </div>

  {/* DESCRIPTION */}
  <div className="max-w-3xl mx-auto">
    <p className="
      text-xl
      lg:text-xl
      leading-relaxed
      font-light
      text-gray-900
    ">
      &quot;{activeTestimonial.message}&quot;
    </p>
  </div>

</div>


        {/* CUSTOMER IMAGES */}
        <div className="mt-16 flex justify-center items-start gap-20">

          {testimonials.map((testimonial, index) => {

            const isActive = activeIndex === index;

            return (
              <button
                key={testimonial.name}
                onClick={() => setActiveIndex(index)}
                className="group flex flex-col items-center"
              >

                {/* IMAGE */}
                <div
                  className={`
                    relative
                    w-28
                    h-28
                    rounded-full
                    overflow-hidden
                    transition-all
                    duration-500
                    ${
                      isActive
                        ? "opacity-100 scale-105"
                        : "opacity-30 scale-95"
                    }
                  `}
                >

                  <Image
                    src={testimonial.image}
                    alt={testimonial.name}
                    fill
                    className="object-cover"
                  />

                </div>


                {/* NAME */}
                <p
                  className={`
                    mt-5
                    text-lg
                    italic
                    transition-all
                    duration-500
                    ${
                      isActive
                        ? "text-gray-700 opacity-100"
                        : "text-gray-400 opacity-40"
                    }
                  `}
                >
                  {testimonial.name}
                </p>

              </button>
            );

          })}

        </div>

      </div>

    </section>
  );
}