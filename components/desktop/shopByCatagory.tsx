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

export default function ShopByCategory() {
  return (
    <section className="w-full bg-[#f8f8f8] py-16 md:py-20 lg:py-24">

      {/* HEADING */}
      <div className="text-center mb-10 md:mb-14">
        <h2 className="text-2xl md:text-2xl lg:text-3xl font-sans text-gray-800">
          Shop By Category
        </h2>
      </div>

      {/* CATEGORY CONTAINER */}
      <div className="max-w-[1700px] mx-auto px-6 md:px-8 lg:px-12">

        <div
          className="
            grid
            grid-cols-1
            md:grid-cols-2
            lg:grid-cols-5
            xl:grid-cols-5
            gap-6
          "
        >

          {categories.map((category) => (

            <div
              key={category.title}
              className="
                group
                relative
               h-[260px] md:h-[280px] lg:h-[320px]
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
                  duration-700
                  group-hover:scale-105
                "
              />

              {/* DARK OVERLAY */}
              <div
                className="
                  absolute
                  inset-0
                  bg-black/30
                  group-hover:bg-black/40
                  transition
                  duration-500
                "
              />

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
                  px-5
                "
              >

                {/* CATEGORY TITLE */}
                <h3
                  className="
                    text-white
                    text-2xl
                    md:text-2xl
                    lg:text-2xl
                    font-light
                    tracking-wide
                    drop-shadow-md
                    max-w-[260px]
                  "
                >
                  {category.title}
                </h3>

                {/* BUTTON */}
  <button
  className="
    group relative overflow-hidden
    px-5 py-2
    rounded-md
    border border-white
    text-lg
  "
>
  {/* White background */}
  <span
    className="
      absolute inset-0
      bg-white
      origin-left
      scale-x-100
      group-hover:scale-x-0
      transition-transform duration-500 ease-in-out
    "
  />

  {/* Text */}
  <span
    className="
      relative z-10
      text-black
      group-hover:text-white
      transition-colors duration-300
    "
  >
    {category.button}
  </span>
</button>
              </div>

            </div>

          ))}

        </div>

      </div>

    </section>
  );
}