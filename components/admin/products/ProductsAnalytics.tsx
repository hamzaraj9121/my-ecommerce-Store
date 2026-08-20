"use client";

import React from "react";
import { Package, CheckCircle2, DollarSign, Layers } from "lucide-react";
import { ProductType } from "./types";

interface ProductsAnalyticsProps {
  products: ProductType[];
}

export const ProductsAnalytics: React.FC<ProductsAnalyticsProps> = ({ products }) => {
  const totalProducts = products.length;
  const inStockCount = products.filter((p) => p.stock > 0).length;
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;
  const totalValue = products.reduce((acc, p) => acc + p.price * p.stock, 0);
  const categoriesCount = Array.from(new Set(products.map((p) => p.category))).length;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Card 1: Total Products */}
      <div className="bg-white border border-slate-700/60 p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-sans text-slate-400 uppercase tracking-wider">
            Total Products
          </span>
          <div className="p-2 rounded-lg text-indigo-400">
            <Package className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl text-black font-bold mt-2">{totalProducts}</div>
        <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
          <span className="text-emerald-400 font-medium">{inStockCount} available</span> in store
        </div>
      </div>

      {/* Card 2: Stock Status */}
      <div className="border p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-sans text-slate-400 uppercase tracking-wider">
            Stock Status
          </span>
          <div className="p-2 rounded-lg text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-bold text-emerald-400 mt-2">{inStockCount}</div>
        <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
          {lowStockCount > 0 && <span className="text-amber-400">{lowStockCount} low stock</span>}
          {outOfStockCount > 0 && (
            <span className="text-rose-400">({outOfStockCount} out of stock)</span>
          )}
        </div>
      </div>

      {/* Card 3: Total Value */}
      <div className="border p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-sans text-slate-400 uppercase tracking-wider">
            Total Value
          </span>
          <div className="p-2 rounded-lg text-emerald-400">
            <DollarSign className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-bold text-black mt-2">
          ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div className="text-xs text-slate-400 mt-1">Inventory market value</div>
      </div>

      {/* Card 4: Categories */}
      <div className="border p-4 sm:p-5 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-sans text-slate-400 uppercase tracking-wider">
            Categories
          </span>
          <div className="p-2 rounded-lg text-purple-400">
            <Layers className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-bold text-black mt-2">{categoriesCount}</div>
        <div className="text-xs text-slate-400 mt-1">Active categories</div>
      </div>
    </div>
  );
};
