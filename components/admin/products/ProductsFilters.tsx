"use client";

import React from "react";
import { Search, X, Filter, Grid, List } from "lucide-react";
import { ViewMode } from "./types";
import { PRESET_CATEGORIES } from "./data";
import { ProductType } from "./types";

interface ProductsFiltersProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  stockFilter: string;
  setStockFilter: (filter: string) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  products: ProductType[];
}

export const ProductsFilters: React.FC<ProductsFiltersProps> = ({
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  stockFilter,
  setStockFilter,
  viewMode,
  setViewMode,
  products,
}) => {
  const categoryOptions = Array.from(
    new Set([...PRESET_CATEGORIES, ...products.map((p) => p.category)])
  );

  return (
    <div className="flex flex-col md:flex-row gap-4 items-center justify-between border p-4">
      {/* Search Bar */}
      <div className="relative w-full md:w-96">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search by product, brand, color..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-slate-700/80 rounded-xl text-sm text-slate-700 focus:outline-none transition"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-between md:justify-end">
        {/* Category Dropdown Filter */}
        <div className="flex items-center gap-2 border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs text-black">
          <Filter className="w-3.5 h-3.5 text-indigo-400" />
          <span>Cat:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-transparent text-black focus:outline-none cursor-pointer font-medium"
          >
            <option value="All" className="bg-white">
              All Categories
            </option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat} className="bg-white">
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Stock Filter */}
        <div className="flex items-center gap-2 bg-white border border-black rounded-xl px-3 py-1.5 text-xs text-black">
          <span>Stock:</span>
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="bg-transparent text-black focus:outline-none cursor-pointer font-medium"
          >
            <option value="All" className="bg-white">
              All Stock
            </option>
            <option value="In Stock" className="bg-white">
              In Stock (&gt;5)
            </option>
            <option value="Low Stock" className="bg-white">
              Low Stock (1-5)
            </option>
            <option value="Out of Stock" className="bg-white">
              Out of Stock (0)
            </option>
          </select>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center bg-white p-1 rounded-xl border border-slate-700/80">
          <button
            onClick={() => setViewMode("grid")}
            className={`p-1.5 rounded-lg transition ${
              viewMode === "grid"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
            title="Grid View"
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode("table")}
            className={`p-1.5 rounded-lg transition ${
              viewMode === "table"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
            title="Table View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
