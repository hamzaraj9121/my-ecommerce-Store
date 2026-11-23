"use client";

import { Provider } from "react-redux";
import { store } from "@/store/store";
import CartDrawer from "@/components/CartDrawer";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      {children}
      <CartDrawer />
    </Provider>
  );
}