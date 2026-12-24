"use client";

import Link from "next/link";
import Image from "next/image";
import { useDispatch, useSelector } from "react-redux";
import { removeFromCart, updateQuantity } from "@/store/slices/cartslice";
import type { AppDispatch, RootState } from "@/store/store";

export default function CartPage() {
  const dispatch = useDispatch<AppDispatch>();
  const items = useSelector((state: RootState) => state.cart.items);
  const isServerSynced = useSelector(
    (state: RootState) => state.cart.isServerSynced
  );
  const isSyncing = useSelector(
    (state: RootState) => state.cart.isSyncing
  );
  const syncError = useSelector(
    (state: RootState) => state.cart.syncError
  );
  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);

  if (!isServerSynced || isSyncing) {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-5xl flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-gray-500">Your cart</p>
        <h1 className="mt-4 text-3xl font-semibold text-gray-900">
          {isSyncing ? "Updating your cart..." : "Loading your cart..."}
        </h1>
        {syncError ? (
          <p role="alert" className="mt-4 text-sm text-red-600">{syncError}</p>
        ) : null}
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto flex min-h-[60vh] w-full max-w-5xl flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-gray-500">Your cart</p>
        <h1 className="mt-4 text-3xl font-semibold text-gray-900">Your cart is empty</h1>
        <Link href="/collections" className="mt-8 bg-black px-6 py-3 text-sm font-semibold uppercase tracking-wider text-white">Continue shopping</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12 lg:px-8">
      <div className="flex items-end justify-between border-b border-gray-200 pb-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-gray-500">Your cart</p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">Shopping bag</h1>
        </div>
        <span className="text-sm text-gray-500">{items.length} item{items.length === 1 ? "" : "s"}</span>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="divide-y divide-gray-200">
          {syncError ? (
            <p
              role="alert"
              className="mb-6 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {syncError}
            </p>
          ) : null}
          {items.map((item) => (
            <article key={`${item.productId}-${item.size}-${item.color}`} className="flex gap-4 py-6 first:pt-0">
              <div className="relative h-32 w-24 shrink-0 overflow-hidden bg-gray-100">
                {item.image ? <Image src={item.image} alt={item.name} fill className="object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-4">
                  <div>
                    <Link href={`/products/${item.slug}`} className="font-semibold text-gray-900 hover:underline">{item.name}</Link>
                    <p className="mt-2 text-sm text-gray-500">Color: {item.color} - Size: {item.size}</p>
                  </div>
                  <p className="font-semibold text-gray-900">Rs. {(item.price * item.quantity).toLocaleString()}</p>
                </div>
                <div className="mt-5 flex items-center justify-between">
                  <div className="flex items-center border border-gray-300">
                    <button type="button" onClick={() => dispatch(updateQuantity({ ...item, quantity: item.quantity - 1 }))} disabled={isSyncing} className="px-3 py-1.5" aria-label={`Decrease ${item.name} quantity`}>-</button>
                    <span className="min-w-8 text-center text-sm">{item.quantity}</span>
                    <button type="button" onClick={() => dispatch(updateQuantity({ ...item, quantity: item.quantity + 1 }))} className="px-3 py-1.5" aria-label={`Increase ${item.name} quantity`} disabled={isSyncing || item.quantity >= item.maxQuantity}>+</button>
                  </div>
                  <button type="button" onClick={() => dispatch(removeFromCart(item))} disabled={isSyncing} className="text-sm text-gray-500 underline underline-offset-4 hover:text-black">Remove</button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <aside className="h-fit border-t border-gray-200 pt-6 lg:border lg:p-6">
          <h2 className="text-lg font-semibold text-gray-900">Order summary</h2>
          <div className="mt-6 flex justify-between text-base font-semibold text-gray-900"><span>Subtotal</span><span>Rs. {subtotal.toLocaleString()}</span></div>
          <p className="mt-3 text-sm leading-6 text-gray-500">Shipping and taxes are calculated at checkout.</p>
          <Link href="/checkout" className="mt-6 block bg-black px-6 py-4 text-center text-sm font-semibold uppercase tracking-wider text-white hover:bg-gray-800">Checkout</Link>
        </aside>
      </div>
    </main>
  );
}
