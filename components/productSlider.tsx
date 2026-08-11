import Image from "next/image";


const products = [
  {
    id: 1,
    image: "/products/best-seller-shawl-2.jpg",
  },
  {
    id: 2,
    image: "/products/best-seller-shawl-4.jpg",
  },
  {
    id: 3,
    image: "/products/best-seller-shawl.jpg",
  },
  {
    id: 4,
    image: "/products/shawl.jpg",
  },
  {
    id: 5,
    image: "/products/best-seller-shawl3.jpg",
  },
];

export default function ProductSlider() {
  return (
    <section className="py-14 overflow-hidden bg-white">
      {/* Heading */}
      <div className="text-center mb-8">
        <p className="uppercase tracking-[4px] font-sans text-gray-500 text-sm">
          Trending Collection
        </p>

        <h2 className="text-2xl font-sans mt-2">
          Explore Our Shawl Collection
        </h2>
      </div>

      {/* Slider */}
      <div className="overflow-hidden">
        <div className="flex gap-6 animate-marquee w-max">
          {products.concat(products).map((product, index) => (
            <div
              key={index}
              className="relative min-w-[280px] h-[420px] overflow-hidden rounded-xl shadow-md"
            >
              <Image
                src={product.image}
                alt={`Shawl ${product.id}`}
                fill
                className="object-cover transition-transform duration-500 hover:scale-105"
              />

              {/* Optional Hover Overlay */}
              <div className="absolute inset-0 bg-black/0 hover:bg-black/20 transition-all duration-300 flex items-center justify-center">
                <button className="opacity-0 hover:opacity-100 bg-white text-black px-6 py-2 rounded-md font-medium transition-all duration-300">
                  View Collection
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}