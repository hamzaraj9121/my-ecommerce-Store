"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import {
  closeCart,
  removeFromCart,
  updateQuantity,
} from "@/store/slices/cartslice";
import type { AppDispatch, RootState } from "@/store/store";

export default function CartDrawer() {
  const dispatch = useDispatch<AppDispatch>();
  const {
    items,
    isCartOpen,
    isServerSynced,
    isSyncing,
  } = useSelector((state: RootState) => state.cart);
  const syncError = useSelector(
    (state: RootState) => state.cart.syncError
  );
  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      <button
        type="button"
        aria-label="Close cart"
        onClick={() => dispatch(closeCart())}
        className="absolute inset-0 bg-black/40"
      />
      <aside
        aria-label="Shopping cart"
        className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
              Your bag
            </p>
            <h2 className="mt-1 text-xl font-semibold text-gray-900">
              Shopping cart
            </h2>
          </div>
          <button
            type="button"
            onClick={() => dispatch(closeCart())}
            aria-label="Close cart"
            className="rounded-full p-2 text-gray-600 transition hover:bg-gray-100 hover:text-black"
          >
            <X size={20} />
          </button>
        </div>

        {syncError ? (
          <p
            role="alert"
            className="border-b border-red-200 bg-red-50 px-6 py-3 text-sm text-red-700"
          >
            {syncError}
          </p>
        ) : null}

        {!isServerSynced || isSyncing ? (
          <div
            aria-busy="true"
            className="flex flex-1 items-center justify-center px-6 text-sm text-gray-500"
          >
            Updating cart...
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <p className="text-lg font-semibold text-gray-900">Your cart is empty</p>
            <Link
              href="/collections"
              onClick={() => dispatch(closeCart())}
              className="mt-6 bg-black px-6 py-3 text-sm font-semibold uppercase tracking-wider text-white"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 divide-y divide-gray-200 overflow-y-auto px-6">
              {items.map((item) => (
                <article
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="flex gap-4 py-5"
                >
                  <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-gray-100">
                    {item.image ? (
                      <img
      src={item.image}
      alt={item.name}
      className="h-full w-full object-cover"
    />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={() => dispatch(closeCart())}
                      className="line-clamp-2 text-sm font-semibold text-gray-900 hover:underline"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 text-xs text-gray-500">
                      {item.color} / {item.size}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex items-center border border-gray-300">
                        <button
                          type="button"
                          onClick={() =>
                            dispatch(
                              updateQuantity({
                                ...item,
                                quantity: item.quantity - 1,
                              })
                            )
                          }
                          aria-label={`Decrease ${item.name} quantity`}
                          disabled={isSyncing}
                          className="px-2.5 py-1 text-sm"
                        >
                          -
                        </button>
                        <span className="min-w-7 text-center text-xs">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            dispatch(
                              updateQuantity({
                                ...item,
                                quantity: item.quantity + 1,
                              })
                            )
                          }
                          aria-label={`Increase ${item.name} quantity`}
                          disabled={
                            isSyncing || item.quantity >= item.maxQuantity
                          }
                          className="px-2.5 py-1 text-sm disabled:cursor-not-allowed disabled:text-gray-300"
                        >
                          +
                        </button>
                      </div>
                      <p className="text-sm font-semibold text-gray-900">
                        Rs. {(item.price * item.quantity).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => dispatch(removeFromCart(item))}
                      disabled={isSyncing}
                      className="mt-2 text-xs text-gray-500 underline underline-offset-4 hover:text-black"
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="border-t border-gray-200 px-6 py-5">
              <div className="flex justify-between text-base font-semibold text-gray-900">
                <span>Subtotal</span>
                <span>Rs. {subtotal.toLocaleString()}</span>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Shipping and taxes are calculated at checkout.
              </p>
              <Link
                href="/checkout"
                onClick={() => dispatch(closeCart())}
                className="mt-5 block bg-black px-6 py-4 text-center text-sm font-semibold uppercase tracking-wider text-white hover:bg-gray-800"
              >
                Checkout
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
