import type { Middleware } from "@reduxjs/toolkit";
import {
  addToCart,
  clearCart,
  clearCartSyncError,
  hydrateCart,
  removeFromCart,
  setCartSyncError,
  updateQuantity,
  type CartState,
} from "@/store/slices/cartslice";
import {
  addServerCartItem,
  deleteServerCartItem,
  getServerCart,
  updateServerCartItem,
} from "@/lib/cart/clientCart";

interface CartRootState {
  cart: CartState;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Unable to synchronize your cart.";
}

function getWarnings(
  mutationWarnings: string[],
  cartWarnings: string[]
): string {
  return [...mutationWarnings, ...cartWarnings].join(" ");
}

export const cartSyncMiddleware: Middleware<object, CartRootState> =
  (store) => (next) => (action) => {
    const previousState = store.getState();
    const wasSyncing = previousState.cart.isSyncing;
    const previousItem =
      removeFromCart.match(action) || updateQuantity.match(action)
        ? previousState.cart.items.find(
            (item) =>
              item.productId === action.payload.productId &&
              item.size === action.payload.size &&
              item.color === action.payload.color
          )
        : undefined;
    const previousItems =
      clearCart.match(action) ? previousState.cart.items : [];

    const result = next(action);
    if (
      wasSyncing ||
      !store.getState().cart.isServerSynced
    ) {
      return result;
    }

    if (addToCart.match(action)) {
      void (async () => {
        try {
          const item = action.payload;
          const mutation = await addServerCartItem(
            {
              productId: item.productId,
              quantity: item.quantity,
              size: item.size,
              color: item.color,
            },
            globalThis.crypto.randomUUID()
          );
          const serverCart = await getServerCart();
          store.dispatch(hydrateCart(serverCart.items));
          const warningMessage = getWarnings(
            mutation.warnings,
            serverCart.warnings
          );
          if (warningMessage) {
            store.dispatch(setCartSyncError(warningMessage));
          } else {
            store.dispatch(clearCartSyncError());
          }
        } catch (error) {
          store.dispatch(setCartSyncError(getErrorMessage(error)));
        }
      })();
    }

    if (updateQuantity.match(action) && previousItem?.id) {
      void (async () => {
        try {
          await updateServerCartItem(
            previousItem.id!,
            action.payload.quantity
          );
          const serverCart = await getServerCart();
          store.dispatch(hydrateCart(serverCart.items));
          if (serverCart.warnings.length > 0) {
            store.dispatch(
              setCartSyncError(serverCart.warnings.join(" "))
            );
          } else {
            store.dispatch(clearCartSyncError());
          }
        } catch (error) {
          store.dispatch(setCartSyncError(getErrorMessage(error)));
        }
      })();
    }

    if (removeFromCart.match(action) && previousItem?.id) {
      void (async () => {
        try {
          await deleteServerCartItem(previousItem.id!);
          const serverCart = await getServerCart();
          store.dispatch(hydrateCart(serverCart.items));
          if (serverCart.warnings.length > 0) {
            store.dispatch(
              setCartSyncError(serverCart.warnings.join(" "))
            );
          } else {
            store.dispatch(clearCartSyncError());
          }
        } catch (error) {
          store.dispatch(setCartSyncError(getErrorMessage(error)));
        }
      })();
    }

    if (clearCart.match(action)) {
      void (async () => {
        try {
          await Promise.all(
            previousItems
              .filter((item) => item.id)
              .map((item) => deleteServerCartItem(item.id!))
          );
          const serverCart = await getServerCart();
          store.dispatch(hydrateCart(serverCart.items));
          if (serverCart.warnings.length > 0) {
            store.dispatch(
              setCartSyncError(serverCart.warnings.join(" "))
            );
          } else {
            store.dispatch(clearCartSyncError());
          }
        } catch (error) {
          store.dispatch(setCartSyncError(getErrorMessage(error)));
        }
      })();
    }

    return result;
  };
