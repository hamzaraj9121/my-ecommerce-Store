"use client";

import { useState } from "react";
import {
  Menu,
  Search,
  Heart,
  ShoppingCart,
  User,
} from "lucide-react";
import Sidebar from "./sidebaar";

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white shadow-sm">
        <div className="max-w-7xl mx-auto h-16 flex items-center justify-between px-5">

          {/* Left */}
          <div className="flex text-black items-center gap-4">
            <button onClick={() => setOpen(true)}>
              <Menu size={28} />
            </button>

            <h1 className="text-2xl text-black font-bold tracking-wider">
              CLOTHIX
            </h1>
          </div>

          {/* Search */}
          <div className="hidden md:flex text-black items-center border rounded-full px-4 py-2 w-[420px]">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search Products..."
              className="w-full outline-none px-3"
            />
          </div>

          {/* Right */}
          <div className="flex items-center gap-5">

            <button className="text-black">
              <Heart />
            </button>

            <button className="relative text-black">
              <ShoppingCart />
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs h-5 w-5 rounded-full flex justify-center items-center">
                2
              </span>
            </button>

            <button className="text-black">
              <User />
            </button>

          </div>
        </div>
      </header>

      <Sidebar open={open} setOpen={setOpen} />
    </>
  );
}