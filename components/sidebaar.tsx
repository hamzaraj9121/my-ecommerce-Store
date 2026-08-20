"use client";

import { X } from "lucide-react";

interface SidebarProps {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const menuItems = [
  "Home",
  "Shawls",
  "Stoles",
  "Gift Sets",
  "Kalamkari",
  "Sozni Embroidery",
];

export default function Sidebar({
  open,
  setOpen,
}: SidebarProps) {
  return (
    <>
      {/* OVERLAY */}
      <div
        onClick={() => setOpen(false)}
        className={`
          fixed
          inset-0
          z-[60]
          bg-black
          transition-opacity
          duration-1000
          ${
            open
              ? "opacity-50 pointer-events-auto"
              : "opacity-0 pointer-events-none"
          }
        `}
      />

      {/* SIDEBAR */}
      <aside
        className={`
          fixed
          top-0
          left-0
          z-[70]
          h-full
          w-[82%]
          max-w-[340px]
          bg-white
          shadow-2xl
          transition-transform
          duration-700
          ease-in-out
          ${
            open
              ? "translate-x-0"
              : "-translate-x-full"
          }
        `}
      >

        {/* HEADER */}
        <div className="h-16 flex items-center justify-between px-5 border-b">

          <h2 className="text-xl font-medium tracking-wider">
            CLOTHIX
          </h2>

          <button
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="
              text-gray-800
              transition-transform
              duration-300
              hover:rotate-90
            "
          >
            <X size={25} />
          </button>

        </div>


        {/* MENU */}
        <nav className="px-6 py-10">

          <ul className="space-y-7">

            {menuItems.map((item, index) => (

              <li
                key={item}
                className={`
                  transition-all
                  duration-700
                  ease-out
                  ${
                    open
                      ? "opacity-100 translate-x-0"
                      : "opacity-0 -translate-x-10"
                  }
                `}
                style={{
                  transitionDelay: open
                    ? `${300 + index * 120}ms`
                    : "0ms",
                }}
              >

                <button
                  onClick={() => setOpen(false)}
                  className="
                    text-lg
                    text-gray-800
                    font-light
                    tracking-wide
                    hover:text-gray-500
                    transition-colors
                    duration-300
                  "
                >
                  {item}
                </button>

              </li>

            ))}

          </ul>

        </nav>

      </aside>
    </>
  );
}