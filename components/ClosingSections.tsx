import Image from "next/image";

const testimonials = [
  {
    quote:
      "The quality feels luxurious, and every piece looks elevated without trying too hard.",
    name: "Mina R.",
    role: "Verified Customer",
  },
  {
    quote:
      "Fast delivery, beautiful packaging, and staples I reach for every week.",
    name: "Dylan K.",
    role: "Style Member",
  },
  {
    quote:
      "I love how the collection balances comfort and confidence in one outfit.",
    name: "Sara P.",
    role: "Repeat Buyer",
  },
];

const galleryImages = [
  "/products/best-seller-shawl-2.jpg",
  "/products/top-product.jpg",
  "/products/best-seller-shawl3.jpg",
  "/products/shawl.jpg",
];

export default function ClosingSections() {
  return (
    <section className="bg-[#f7f4ee] py-20">
      <div className="max-w-7xl mx-auto px-5 space-y-8">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-[2rem] border border-stone-200 bg-white p-8 shadow-sm">
            <p className="text-sm uppercase tracking-[0.35em] text-stone-500">
              Customer Testimonials
            </p>
            <h3 className="mt-3 text-3xl font-semibold text-stone-900">
              Loved by customers who value comfort and style
            </h3>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {testimonials.map((item) => (
                <div key={item.name} className="rounded-2xl bg-stone-50 p-4">
                  <p className="text-sm leading-7 text-stone-700">“{item.quote}”</p>
                  <div className="mt-4">
                    <p className="font-semibold text-stone-900">{item.name}</p>
                    <p className="text-sm text-stone-500">{item.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] bg-stone-900 p-8 text-white shadow-sm">
            <p className="text-sm uppercase tracking-[0.35em] text-stone-400">
              Newsletter Signup
            </p>
            <h3 className="mt-3 text-3xl font-semibold">
              Join the list for first access to new drops
            </h3>
            <p className="mt-4 text-sm leading-7 text-stone-300">
              Receive exclusive offers, styling tips, and early access before every launch.
            </p>

            <form className="mt-6 flex flex-col gap-3">
              <input
                type="email"
                placeholder="Enter your email"
                className="rounded-full border border-stone-700 bg-stone-800 px-4 py-3 text-sm text-white outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="rounded-full bg-amber-500 px-4 py-3 text-sm font-semibold text-stone-900 transition hover:bg-amber-400"
              >
                Subscribe Now
              </button>
            </form>

            <p className="mt-4 text-sm text-stone-400">
              No spam — just thoughtful updates from our studio.
            </p>
          </div>
        </div>

        <div className="rounded-[2rem] border border-stone-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-stone-500">
                Instagram Gallery
              </p>
              <h3 className="mt-2 text-3xl font-semibold text-stone-900">
                Style moments from our community
              </h3>
            </div>
            <a href="#" className="text-sm font-medium text-stone-600 hover:text-stone-900">
              @modestloom
            </a>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {galleryImages.map((image, index) => (
              <div key={image} className="group overflow-hidden rounded-2xl">
                <div className="relative h-64">
                  <Image
                    src={image}
                    alt={`Instagram style ${index + 1}`}
                    fill
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

       
      </div>
    </section>
  );
}
