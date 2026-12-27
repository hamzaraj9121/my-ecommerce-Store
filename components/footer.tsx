import Link from "next/link";

export default function Footer() {
    return (
        <footer className="bg-black px-8 py-10 text-white">
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 w-full">
              <h4 className="w-full text-5xl font-black uppercase tracking-[-0.04em] leading-[0.95] sm:text-6xl md:text-7xl">
                CLOTHIX
              </h4>
            </div>

            <div className="grid gap-10 sm:grid-cols-2">
              <div className="space-y-4 text-sm sm:text-base text-white/90">
                <Link className="block transition hover:text-white" href="/return-policy">Exchange & Returns</Link>
                <Link className="block transition hover:text-white" href="/store-policy">Shipping, Payment & Cancellations</Link>
              </div>

              <div className="space-y-4 text-sm sm:text-base text-white/90">
                <p>About Us</p>
                <p>Retail Stores</p>
                <Link className="block transition hover:text-white" href="/store-policy#contact">Contact Us</Link>
              </div>
            </div>

            <div className="mt-14 border-t border-white/10 pt-6 text-center text-sm text-white/60">
              © Copyright Reserved by Outfitters 2025
            </div>
          </div>
        </footer>
    )
}