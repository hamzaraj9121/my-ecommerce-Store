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
const CART_MIRROR_VERSION_KEY = "clothix-cart-mirror-version";
const CART_MIRROR_VERSION = "server-v1";

let cartInitialization: Promise<void> | null = null;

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
    if (localStorage.getItem(CART_MIRROR_VERSION_KEY) === CART_MIRROR_VERSION) {
      return [];
    }

    const saved = JSON.parse(localStorage.getItem(CART_KEY) ?? "[]");
    if (!Array.isArray(saved)) {
      return [];
    }

    return saved.filter((value): value is CartItem => {
      if (!isCartItem(value)) {
        return false;
      }

      const item = value as CartItem & Record<string, unknown>;
      return !("id" in item) && !("available" in item);
    });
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

function initializeCart(): Promise<void> {
  if (!cartInitialization) {
    cartInitialization = (async () => {
      const legacyItems = readLocalCart();
      const migrationId =
        legacyItems.length > 0 ? readMigrationId() : null;
      const serverCart = await getServerCart();
      let authoritativeCart = serverCart;
      const warnings = [...serverCart.warnings];

      if (migrationId) {
        warnings.length = 0;
        for (const [index, item] of legacyItems.entries()) {
          const response = await addServerCartItem(
            {
              productId: item.productId,
              quantity: item.quantity,
              size: item.size,
              color: item.color,
            },
            `legacy-cart:${migrationId}:${index}`
          );
          warnings.push(...response.warnings);
        }

        authoritativeCart = await getServerCart();
        warnings.push(...authoritativeCart.warnings);
      }

      store.dispatch(hydrateCart(authoritativeCart.items));
      store.dispatch(markServerCartReady());
      if (warnings.length > 0) {
        store.dispatch(setCartSyncError(warnings.join(" ")));
      } else {
        store.dispatch(clearCartSyncError());
      }
    })().catch((error: unknown) => {
      cartInitialization = null;
      store.dispatch(
        setCartSyncError(
          error instanceof Error
            ? error.message
            : "Unable to synchronize your cart."
        )
      );
    });
  }

  return cartInitialization;
}

export default function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    let previousItems = store.getState().cart.items;
    let wasReady = false;
    const unsubscribe = store.subscribe(() => {
      const cart = store.getState().cart;
      if (!cart.isServerSynced) {
        previousItems = cart.items;
        return;
      }
      if (wasReady && cart.items === previousItems) {
        return;
      }

      previousItems = cart.items;
      wasReady = true;
      try {
        localStorage.setItem(CART_KEY, JSON.stringify(cart.items));
        localStorage.setItem(CART_MIRROR_VERSION_KEY, CART_MIRROR_VERSION);
      } catch {
        store.dispatch(
          setCartSyncError("Your cart could not be saved in this browser.")
        );
      }
    });

    void initializeCart();

    return () => {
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