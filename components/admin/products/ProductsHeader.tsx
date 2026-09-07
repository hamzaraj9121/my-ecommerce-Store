"use client";

import React from "react";
import { Sparkles, RefreshCw, Plus } from "lucide-react";

interface ProductsHeaderProps {
  totalProducts: number;
  loading: boolean;
  onRefresh: () => void;
  onOpenModal: () => void;
}

export const ProductsHeader: React.FC<ProductsHeaderProps> = ({
  totalProducts,
  loading,
  onRefresh,
  onOpenModal,
}) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-700/60">
      <div>
        <div className="flex items-center gap-2 text-black text-xs font-semibold uppercase tracking-wider mb-1">
          <Sparkles className="w-4 h-4" /> Admin Dashboard
        </div>
        <h1 className="text-3xl font-sans text-black tracking-tight flex items-center gap-3">
          Products Management
          <span className="text-xs bg-indigo-500/20 text-indigo-300 font-medium px-2.5 py-1 rounded-full border border-indigo-500/30">
            {totalProducts} Items
          </span>
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Manage product listings, pricing, color variations, stock levels, and store images.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onRefresh}
          className="p-2.5 text-black transition"
          title="Refresh Products"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>

        <button
          onClick={onOpenModal}
          className="group flex items-center gap-2 bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold px-5 py-3 rounded-xl shadow-lg shadow-indigo-500/25 active:scale-95 transition-all duration-200"
        >
          <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
          <span>Add Product</span>
        </button>
      </div>
    </div>
  );
};
