import Image from "next/image";

export default function TopPick() {
  return (
    <section className="max-w-7xl bg-white mx-auto px-0 py-16">

      {/* Heading */}
      <div className="text-center mb-10">
        <p className="text-sm uppercase tracking-[2px] text-gray-500">
          Featured Collection
        </p>

        <h2 className="text-3xl font-sans mt-2">
          Top Pick For You
        </h2>

        <p className="text-gray-600 mt-3">
          Discover our best-selling fashion collection.
        </p>
      </div>

      {/* Banner */}
      <div className="relative overflow-hidden rounded-none">

        <Image
          src="/banners/top-product.jpg"
          alt="Top Pick"
          width={1600}
          height={800}
          className="w-full h-[600px] object-cover"
        />

        {/* Dark Overlay */}
        <div className="absolute inset-0 bg-black/35"></div>

        {/* Content */}
        <div className="absolute inset-0 flex items-center">

          <div className="ml-16 max-w-lg text-white">

            <span className="bg-white text-black px-4 py-1 rounded-full text-sm font-semibold">
              NEW ARRIVAL
            </span>

            <h3 className="text-5xl font-sans mt-5">
              Premium Summer Collection
            </h3>

            <p className="mt-5 text-lg font-sans leading-8">
              Upgrade your wardrobe with our latest premium
              fashion. Designed for comfort, elegance, and style.
            </p>

            <button className="mt-8 px-8 py-4 bg-white text-black rounded-full font-semibold hover:bg-black hover:text-white transition">
              Shop Now
            </button>

          </div>

        </div>

      </div>

    </section>
  );
}