"use client";

import { useEffect } from "react";
import { Provider } from "react-redux";
import { store } from "@/store/store";
import {
  clearCartSyncError,
  hydrateCart,
  markServerCartReady,
  setCartSyncError,
  type CartItem,
} from "@/store/slices/cartslice";
import CartDrawer from "@/components/CartDrawer";
import {
  addServerCartItem,
  getServerCart,
} from "@/lib/cart/clientCart";

const CART_KEY = "clothix-cart";
const CART_MIGRATION_ID_KEY = "clothix-cart-migration-id";

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const item = value as Record<string, unknown>;
  return (
    typeof item.productId === "string" &&
    typeof item.name === "string" &&
    typeof item.slug === "string" &&
    typeof item.image === "string" &&
    typeof item.price === "number" &&
    typeof item.quantity === "number" &&
    typeof item.size === "string" &&
    typeof item.color === "string" &&
    typeof item.maxQuantity === "number"
  );
}

function readLocalCart(): CartItem[] {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter(isCartItem) : [];
  } catch {
    return [];
  }
}

function readMigrationId(): string {
  const existing = localStorage.getItem(CART_MIGRATION_ID_KEY);
  if (existing) {
    return existing;
  }

  const migrationId = globalThis.crypto.randomUUID();
  localStorage.setItem(CART_MIGRATION_ID_KEY, migrationId);
  return migrationId;
}

export default function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    let cancelled = false;
    const localItems = readLocalCart();
    store.dispatch(hydrateCart(localItems));

    const unsubscribe = store.subscribe(() => {
      try {
        localStorage.setItem(CART_KEY, JSON.stringify(store.getState().cart.items));
      } catch {
        store.dispatch(
          setCartSyncError("Your cart could not be saved in this browser.")
        );
      }
    });

    void (async () => {
      try {
        const serverCart = await getServerCart();
        if (cancelled) {
          return;
        }

        if (localItems.length > 0) {
          const warnings: string[] = [];
          const migrationId = readMigrationId();
          for (const [index, item] of localItems.entries()) {
            const response = await addServerCartItem({
              productId: item.productId,
              quantity: item.quantity,
              size: item.size,
              color: item.color,
            }, `legacy-cart:${migrationId}:${index}`);
            warnings.push(...response.warnings);
          }

          const migratedCart = await getServerCart();
          if (cancelled) {
            return;
          }
          store.dispatch(hydrateCart(migratedCart.items));
          store.dispatch(markServerCartReady());
          localStorage.removeItem(CART_KEY);
          localStorage.removeItem(CART_MIGRATION_ID_KEY);
          const allWarnings = [...warnings, ...migratedCart.warnings];
          if (allWarnings.length > 0) {
            store.dispatch(setCartSyncError(allWarnings.join(" ")));
          } else {
            store.dispatch(clearCartSyncError());
          }
          return;
        }

        if (serverCart.items.length > 0) {
          store.dispatch(hydrateCart(serverCart.items));
          store.dispatch(markServerCartReady());
          if (serverCart.warnings.length > 0) {
            store.dispatch(setCartSyncError(serverCart.warnings.join(" ")));
          } else {
            store.dispatch(clearCartSyncError());
          }
          return;
        }

        store.dispatch(markServerCartReady());
        store.dispatch(clearCartSyncError());
      } catch (error) {
        store.dispatch(
          setCartSyncError(
            error instanceof Error
              ? error.message
              : "Unable to synchronize your cart."
          )
        );
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  return (
    <Provider store={store}>
      {children}
      <CartDrawer />
    </Provider>
  );
}