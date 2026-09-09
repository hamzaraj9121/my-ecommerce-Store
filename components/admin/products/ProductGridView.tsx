"use client";

import React from "react";
import { Edit, Image as ImageIcon, Trash2 } from "lucide-react";
import { ProductType } from "./types";

interface ProductGridViewProps {
  products: ProductType[];
  onDeleteProduct: (id?: string) => void;
  onEditProduct: (product: ProductType) => void;
}

export const ProductGridView: React.FC<ProductGridViewProps> = ({
  products,
  onDeleteProduct,
  onEditProduct,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {products.map((product) => (
        <div
          key={product._id || product.slug}
          className="group bg-white overflow-hidden hover:border-slate-500/80 transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/5 flex flex-col justify-between"
        >
          <div>
            {/* Image Container */}
            <div className="relative aspect-square w-full overflow-hidden bg-slate-900">
              <img
                src={product.images[0] || "/placeholder.jpg"}
                alt={product.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80";
                }}
              />

              {/* Stock Status Badge */}
              <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                {product.stock > 5 ? (
                  <span className="bg-emerald-500/90 text-slate-950 font-bold text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full backdrop-blur-md shadow">
                    In Stock ({product.stock})
                  </span>
                ) : product.stock > 0 ? (
                  <span className="bg-amber-500/90 text-slate-950 font-bold text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full backdrop-blur-md shadow">
                    Low Stock ({product.stock})
                  </span>
                ) : (
                  <span className="bg-rose-500/90 text-white font-bold text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full backdrop-blur-md shadow">
                    Out of Stock
                  </span>
                )}
              </div>

              {/* Product actions */}
              <div className="absolute top-3 right-3 flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-200">
                <button
                  onClick={() => onEditProduct(product)}
                  className="p-2 rounded-xl bg-slate-900/80 text-slate-300 hover:text-indigo-300 hover:bg-slate-900 backdrop-blur-md"
                  title="Edit Product"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDeleteProduct(product._id)}
                  className="p-2 rounded-xl bg-slate-900/80 text-slate-300 hover:text-rose-400 hover:bg-slate-900 backdrop-blur-md"
                  title="Delete Product"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Image count badge */}
              {product.images.length > 1 && (
                <span className="absolute bottom-3 right-3 bg-black/60 text-white text-[11px] font-medium px-2 py-0.5 rounded-md backdrop-blur-sm flex items-center gap-1">
                  <ImageIcon className="w-3 h-3" /> +{product.images.length - 1}
                </span>
              )}
            </div>

            {/* Details */}
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-black">
                <span className="font-semibold text-indigo-400 uppercase tracking-wider">
                  {product.brand}
                </span>
                <span className="bg-slate-700/50 px-2 py-0.5 rounded text-slate-300">
                  {product.category}
                </span>
              </div>

              <h3 className="font-bold text-black text-base line-clamp-1 ">
                {product.name}
              </h3>

              <p className="text-black text-xs line-clamp-2 leading-relaxed">
                {product.description}
              </p>

              {/* Colors */}
              {product.colors && product.colors.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[11px] text-slate-700">Colors:</span>
                  {product.colors.map((c, i) => (
                    <span
                      key={i}
                      className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-700 text-slate-200 border border-slate-600"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Footer Price & Actions */}
          <div className="p-4 pt-0 border-t border-slate-700/40 mt-2 flex items-center justify-between">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold text-red-500">
                  ${product.discountPrice ? product.discountPrice.toFixed(2) : product.price.toFixed(2)}
                </span>
                {product.discountPrice && (
                  <span className="text-xs text-black line-through">
                    ${product.price.toFixed(2)}
                  </span>
                )}
              </div>
            </div>

            <span className="text-[11px] font-mono text-slate-700">
              Stock: <strong className="text-slate-700">{product.stock}</strong>
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};
