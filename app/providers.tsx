"use client";

import { useEffect } from "react";
import { Provider } from "react-redux";
import { store } from "@/store/store";
import {hydrateCart, type CartItem } from "@/store/slices/cartslice";
import CartDrawer from "@/components/CartDrawer";

const CART_KEY = "clothix-cart";

export default function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) ?? "[]");
      if (Array.isArray(saved)) {
        store.dispatch(hydrateCart(saved as CartItem[]));
      }
    } catch {
      // kharab ya blocked storage ko ignore karein
    }

    return store.subscribe(() => {
      try {
        localStorage.setItem(CART_KEY, JSON.stringify(store.getState().cart.items));
      } catch {}
    });
  }, []);

  return (
    <Provider store={store}>
      {children}
      <CartDrawer />
    </Provider>
  );
}