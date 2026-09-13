"use client";

import { useEffect, useState } from "react";
import {
  Menu,
  X,
  Heart,
  ShoppingCart,
  User,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { openCart } from "@/store/slices/cartslice";
import Sidebar from "./../sidebaar";
import type { AppDispatch, RootState } from "@/store/store";

export default function MHeadr() {
  const [open, setOpen] = useState(false);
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

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <>
      {/* MOBILE HEADER */}
      <header
        className={`
          block md:hidden
          fixed
          top-0
          left-0
          right-0
          z-50
          transition-all
          duration-500
          ${
            scrolled
              ? "bg-white backdrop-blur-md shadow-sm"
              : "bg-transparent"
          }
        `}
      >
        <div className="h-16 flex items-center justify-between px-4">

          {/* LEFT */}
          <div className="flex items-center gap-3">

            {/* MENU */}
            <button
              onClick={() => setOpen(!open)}
              aria-label="Open menu"
              className="
                text-black
                transition-transform
                duration-300
                hover:scale-110
              "
            >
              {open ? (
                <X size={25} />
              ) : (
                <Menu size={25} />
              )}
            </button>

            {/* LOGO */}
          <div className="flex items-center">
  <img
    src="/logo/log.png"
    alt="Clothix logo"
    className="w-20 h-20 text-white object-contain"
  />
</div>

          </div>


          {/* RIGHT ICONS */}
          <div className="flex items-center gap-4">

            {/* WISHLIST */}
            <button
              aria-label="Wishlist"
              className="text-black"
            >
              <Heart
                size={21}
                strokeWidth={1.8}
              />
            </button>


            {/* CART */}
            <button
              type="button"
              onClick={() => dispatch(openCart())}
              aria-label="Shopping cart"
              className="relative text-black"
            >
              <ShoppingCart
                size={21}
                strokeWidth={1.8}
              />

              {cartItemCount > 0 && (
                <span
                  className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] text-white"
                >
                  {cartItemCount > 99 ? "99+" : cartItemCount}
                </span>
              )}
            </button>


            {/* USER */}
            <button
              aria-label="Account"
              className="text-black"
            >
              <User
                size={21}
                strokeWidth={1.8}
              />
            </button>

          </div>

        </div>
      </header>


      {/* SIDEBAR */}
      <Sidebar
        open={open}
        setOpen={setOpen}
      />
    </>
  );
}