"use client";

import { useEffect, useState } from "react";
import {
  Search,
  Heart,
  ShoppingCart,
  User,
} from "lucide-react";

export default function DHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);

    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <header
      className={`
        hidden
        md:block
        fixed
        top-0
        left-0
        right-0
        z-50
        transition-all
        duration-500
        ${
          scrolled
            ? "bg-white/95 backdrop-blur-md shadow-sm"
            : "bg-transparent"
        }
      `}
    >

      <div className="max-w-7xl mx-auto h-20 px-8 lg:px-10">

        <div className="h-full flex items-center justify-between">


          {/* LOGO */}
         <div className="flex items-center">
  <img
    src="/logo/log.png"
    alt="Clothix logo"
    className="w-30 h-30 object-contain"
  />
</div>


          {/* NAVIGATION */}
          <nav className="hidden lg:flex items-center gap-8">

            <a
              href="#"
              className="text-sm tracking-wide text-gray-800 hover:text-gray-500 transition"
            >
              Home
            </a>

            <a
              href="#"
              className="text-sm tracking-wide text-gray-800 hover:text-gray-500 transition"
            >
              Shawls
            </a>

            <a
              href="#"
              className="text-sm tracking-wide text-gray-800 hover:text-gray-500 transition"
            >
              Stoles
            </a>

            <a
              href="#"
              className="text-sm tracking-wide text-gray-800 hover:text-gray-500 transition"
            >
              Gift Sets
            </a>

            <a
              href="#"
              className="text-sm tracking-wide text-gray-800 hover:text-gray-500 transition"
            >
              Collections
            </a>

          </nav>


          {/* RIGHT SIDE */}
          <div className="flex items-center gap-5">


            {/* SEARCH */}
            <div
              className="
                hidden
                xl:flex
                items-center
                w-[220px]
                border-b
                border-gray-400
                py-2
              "
            >

              <Search
                size={18}
                className="text-gray-700"
              />

              <input
                type="text"
                placeholder="Search products..."
                className="
                  w-full
                  bg-transparent
                  outline-none
                  px-3
                  text-sm
                  text-gray-800
                  placeholder:text-gray-500
                "
              />

            </div>


            {/* WISHLIST */}
            <button
              aria-label="Wishlist"
              className="
                text-gray-800
                hover:text-gray-500
                transition
              "
            >
              <Heart
                size={21}
                strokeWidth={1.7}
              />
            </button>


            {/* CART */}
            <button
              aria-label="Shopping cart"
              className="
                relative
                text-gray-800
                hover:text-gray-500
                transition
              "
            >

              <ShoppingCart
                size={21}
                strokeWidth={1.7}
              />

              <span
                className="
                  absolute
                  -top-2
                  -right-2
                  w-4
                  h-4
                  rounded-full
                  bg-red-500
                  text-white
                  text-[9px]
                  flex
                  items-center
                  justify-center
                "
              >
                2
              </span>

            </button>


            {/* ACCOUNT */}
            <button
              aria-label="Account"
              className="
                text-gray-800
                hover:text-gray-500
                transition
              "
            >
              <User
                size={21}
                strokeWidth={1.7}
              />
            </button>

          </div>

        </div>

      </div>

    </header>
  );
}