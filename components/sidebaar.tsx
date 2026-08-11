"use client";

import { X } from "lucide-react";

interface Props {
  open: boolean;
  setOpen: (value: boolean) => void;
}

const menus = [
  "Home",
  "Men",
  "Women",
  "Kids",
  "Shoes",
  "Accessories",
  "New Arrival",
  "Sale",
  "Contact",
];

export default function Sidebar({ open, setOpen }: Props) {
  return (
    <>
      {/* Overlay */}
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 bg-black/40 text-black transition-opacity duration-300 z-40
          ${open ? "opacity-100 visible" : "opacity-0 invisible"}
        `}
      />

      {/* Sidebar */}
      <div
        className={`fixed top-0  text-black left-0 h-screen bg-white z-50
        transition-transform duration-300
        w-[35%]
        min-w-[300px]
        max-w-[420px]
        ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className=" flex justify-between items-center p-6 border-b">

          <button onClick={() => setOpen(false)}>
            <X size={30} />
          </button>

          
          <h2 className="text-black font-sans text-2xl">
            Menu
          </h2>


        </div>

        <div className="flex flex-col overflow-y-auto h-[calc(100vh-80px)]">

          {menus.map((item) => (
            <button
              key={item}
                  className="w-full text-left px-8 py-3
                border-b border-gray-200
                hover:bg-gray-100
                text-small font-sans
                transition"
            >
              {item}
            </button>
          ))}

        </div>
       
      </div>
    </>
  );
}