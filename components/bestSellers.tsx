import Image from "next/image";

export default function BestSeller() {
  return (
    <section className="max-w-7xl mx-auto px-5 bg-gray-50 py-24">

      <div className="text-center mb-12">
        <p className="uppercase tracking-[5px] text-gray-500 text-sm">
          Customer Favorite
        </p>

        <h2 className="text-4xl font-bold mt-2">
          Best Seller
        </h2>

        <p className="text-gray-600 mt-3">
          Loved by thousands of customers.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-12 items-center">

        {/* Image */}
        <div className="relative h-[650px] object-cover transition duration-500 hover:scale-105">
          <Image
            src='/banners/Best-Seller.jpg'
            alt="Best Seller"
            fill
            className="object-cover"
          />

          {/* <span className="absolute top-5 left-5 bg-red-600 text-white px-4 py-2 rounded-full font-semibold">
            BEST SELLER
          </span> */}
        </div>

        {/* Details */}
        <div>

          <span className="text-sm uppercase tracking-widest text-gray-500">
            #1 Most Purchased
          </span>

          <h3 className="text-4xl font-bold mt-4">
            Premium Luxe Wedding Shawl 
          </h3>

          <div className="flex items-center mt-6">
            <span className="text-yellow-500 text-2xl">
              ★★★★★
            </span>

            <span className="ml-3 text-gray-600">
              4.9 (1,250 Reviews)
            </span>
          </div>

          <p className="mt-6 text-gray-600 leading-8">
            Crafted from premium cotton with a relaxed oversized fit.
            Soft, breathable, and designed for everyday comfort.
          </p>

          <div className="mt-8 flex items-center gap-4">
            <span className="text-4xl font-bold">
              $39.99
            </span>

            <span className="text-xl text-gray-400 line-through">
              $59.99
            </span>
          </div>

          <div className="mt-6">
            <span className="inline-block bg-green-100 text-green-700 px-4 py-2 rounded-full">
              ✓ 2,000+ Sold
            </span>
          </div>

          <button className="mt-10 bg-black text-white px-10 py-4 hover:bg-gray-800 transition">
            Buy Now
          </button>

        </div>

      </div>
    </section>
  );
}