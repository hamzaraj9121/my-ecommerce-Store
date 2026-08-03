
export default function Footer() {
    return(
         <footer className=" bg-[#161616] px-8 py-10 text-stone-200">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-sm">
              <h4 className="text-2xl font-semibold text-white">CLOTHIX</h4>
              <p className="mt-3 text-sm leading-7 text-stone-400">
                Thoughtfully designed clothing for everyday confidence, crafted to feel as good as it looks.
              </p>
            </div>

            <div className="grid gap-8 sm:grid-cols-3">
              <div>
                <h5 className="text-sm font-semibold uppercase tracking-[0.3em] text-stone-400">
                  Shop
                </h5>
                <ul className="mt-3 space-y-2 text-sm text-stone-300">
                  <li>New Arrivals</li>
                  <li>Bestsellers</li>
                  <li>Everyday Essentials</li>
                </ul>
              </div>
              <div>
                <h5 className="text-sm font-semibold uppercase tracking-[0.3em] text-stone-400">
                  Support
                </h5>
                <ul className="mt-3 space-y-2 text-sm text-stone-300">
                  <li>Shipping & Returns</li>
                  <li>Contact Us</li>
                  <li>Size Guide</li>
                </ul>
              </div>
              <div>
                <h5 className="text-sm font-semibold uppercase tracking-[0.3em] text-stone-400">
                  Follow
                </h5>
                <ul className="mt-3 space-y-2 text-sm text-stone-300">
                  <li>Instagram</li>
                  <li>Pinterest</li>
                  <li>TikTok</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-stone-800 pt-6 text-sm text-stone-500">
            © 2026 ModestLoom. Designed for timeless everyday style.
          </div>
        </footer>
    )
}