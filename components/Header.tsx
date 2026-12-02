"use client";

import { useEffect, useState } from "react";
import {
  Heart,
  Menu,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { openCart } from "@/store/slices/cartslice";
import type { AppDispatch, RootState } from "@/store/store";
import Sidebar from "./sidebaar";

const navigationItems = ["Home", "Shawls", "Stoles", "Gift Sets", "Collections"];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dispatch = useDispatch<AppDispatch>();
  const cartItemCount = useSelector((state: RootState) =>
    state.cart.items.reduce((total, item) => total + item.quantity, 0)
  );

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const desktopBreakpoint = window.matchMedia("(min-width: 768px)");
    const closeMenuOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };

    desktopBreakpoint.addEventListener("change", closeMenuOnDesktop);
    return () =>
      desktopBreakpoint.removeEventListener("change", closeMenuOnDesktop);
  }, []);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          scrolled
            ? "bg-white md:bg-white/95 backdrop-blur-md shadow-sm"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto h-16 max-w-7xl px-4 sm:px-6 md:h-20 md:px-8 lg:px-10">
          <div className="flex h-full items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMenuOpen((current) => !current)}
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                className="text-black transition-transform duration-300 hover:scale-110 md:hidden"
              >
                {menuOpen ? <X size={25} /> : <Menu size={25} />}
              </button>

              <div className="flex items-center">
                <img
                  src="/logo/log.png"
                  alt="Clothix logo"
                  className="h-20 w-20 object-contain md:h-30 md:w-30"
                />
              </div>
            </div>

            <nav className="hidden items-center gap-8 lg:flex">
              {navigationItems.map((item) => (
                <a
                  key={item}
                  href="#"
                  className="text-sm tracking-wide text-gray-800 transition hover:text-gray-500"
                >
                  {item}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-4 sm:gap-5">
              <button
                type="button"
                aria-label="Wishlist"
                className="text-gray-800 transition hover:text-gray-500"
              >
                <Heart size={21} strokeWidth={1.7} />
              </button>

              <button
                type="button"
                aria-label="Shopping cart"
                onClick={() => dispatch(openCart())}
                className="relative text-gray-800 transition hover:text-gray-500"
              >
                <ShoppingCart size={21} strokeWidth={1.7} />
                {cartItemCount > 0 && (
                  <span className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] text-white">
                    {cartItemCount > 99 ? "99+" : cartItemCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                aria-label="Account"
                className="text-gray-800 transition hover:text-gray-500"
              >
                <User size={21} strokeWidth={1.7} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="md:hidden">
        <Sidebar open={menuOpen} setOpen={setMenuOpen} />
      </div>
    </>
  );
}
