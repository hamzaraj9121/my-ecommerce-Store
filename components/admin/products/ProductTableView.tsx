"use client";

import React from "react";
import { Edit, Trash2 } from "lucide-react";

import { ProductType } from "./types";

interface ProductTableViewProps {
  products: ProductType[];
  onDeleteProduct: (id?: string) => void;
  onEditProduct: (product: ProductType) => void;
}

export const ProductTableView: React.FC<ProductTableViewProps> = ({
  products,
  onDeleteProduct,
  onEditProduct,
}) => {
  return (
    <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl overflow-hidden shadow-xl">
      <div className="overflow-x-auto">
        <table className="w-full text-left font-sans text-sm text-black bg-white">
          <thead className="bg-white text-xs font-sans text-black uppercase">
            <tr>
              <th className="px-6 py-4">Product</th>
              <th className="px-6 py-4">Category / Brand</th>
              <th className="px-6 py-4">Colors</th>
              <th className="px-6 py-4">Price</th>
              <th className="px-6 py-4">Stock Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/60">
            {products.map((product) => (
              <tr key={product._id || product.slug} className="hover:bg-white transition">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={product.images[0] || "/placeholder.jpg"}
                      alt={product.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-700 bg-white"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80";
                      }}
                    />
                    <div>
                      <div className="text-md font-sans text-black">{product.name}</div>
                      <div className="text-xs font-sans text-slate-400 line-clamp-1">
                        {product.description}
                      </div>
                    </div>
                  </div>
                </td>

                <td className="px-6 py-4">
                  <div className="font-medium font-sans text-black">{product.category}</div>
                  <div className="text-xs text-indigo-400 font-semibold">{product.brand}</div>
                </td>

                <td className="px-6 py-4">
                  <div className="flex flex-wrap gap-1">
                    {product.colors.map((c, i) => (
                      <span
                        key={i}
                        className="text-[10px] text-black px-2 py-0.5 rounded border border-slate-600"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </td>

                <td className="px-6 py-4">
                  <div className="font-bold text-sans text-black">
                    ${product.price.toFixed(2)}
                  </div>
                  {product.discountPrice && (
                    <div className="text-xs text-sans text-black">
                      Sale: ${product.discountPrice.toFixed(2)}
                    </div>
                  )}
                </td>

                <td className="px-6 py-4">
                  {product.stock > 5 ? (
                    <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 text-xs font-semibold px-2.5 py-1 rounded-full border border-emerald-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> In Stock (
                      {product.stock})
                    </span>
                  ) : product.stock > 0 ? (
                    <span className="inline-flex items-center gap-1.5 bg-amber-500/10 text-amber-400 text-xs font-semibold px-2.5 py-1 rounded-full border border-amber-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span> Low (
                      {product.stock})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 bg-rose-500/10 text-rose-400 text-xs font-semibold px-2.5 py-1 rounded-full border border-rose-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span> Out of Stock
                    </span>
                  )}
                </td>

                <td className="sticky right-0 bg-white px-6 py-4 text-right shadow-[-6px_0_12px_rgba(255,255,255,0.8)]">
                  <button
                    onClick={() => onEditProduct(product)}
                    className="p-2 text-slate-400 hover:text-indigo-400 rounded-lg transition"
                    title="Edit product"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDeleteProduct(product._id)}
                    className="p-2 text-slate-400 hover:text-rose-400 rounded-lg transition"
                    title="Delete product"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
