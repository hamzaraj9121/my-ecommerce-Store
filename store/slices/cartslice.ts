import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface CartItem {
  id?: string;
  productId: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  quantity: number;
  size: string;
  color: string;
  maxQuantity: number;
  available?: boolean;
}

export interface CartState {
  items: CartItem[];
  isCartOpen: boolean;
  isServerSynced: boolean;
  isSyncing: boolean;
  syncError: string;
}

const initialState: CartState = {
  items: [],
  isCartOpen: false,
  isServerSynced: false,
  isSyncing: false,
  syncError: "",
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    hydrateCart: (state, action: PayloadAction<CartItem[]>) => {
      state.items = action.payload;
      state.isSyncing = false;
    },
    addToCart: (state, action: PayloadAction<CartItem>) => {
      void action;
      if (!state.isServerSynced) {
        state.syncError = "Your cart is still loading. Please try again.";
        return;
      }
      if (state.isSyncing) {
        return;
      }
      state.isSyncing = true;
      state.syncError = "";
    },
    updateQuantity: (
      state,
      action: PayloadAction<{ productId: string; size: string; color: string; quantity: number }>
    ) => {
      void action;
      if (!state.isServerSynced || state.isSyncing) {
        return;
      }
      state.isSyncing = true;
      state.syncError = "";
    },
    removeFromCart: (
      state,
      action: PayloadAction<{ productId: string; size: string; color: string }>
    ) => {
      void action;
      if (!state.isServerSynced || state.isSyncing) {
        return;
      }
      state.isSyncing = true;
      state.syncError = "";
    },
    clearCart: (state) => {
      if (!state.isServerSynced || state.isSyncing) {
        return;
      }
      state.isSyncing = true;
      state.syncError = "";
    },
    markServerCartReady: (state) => {
      state.isServerSynced = true;
    },
    setCartSyncError: (state, action: PayloadAction<string>) => {
      state.syncError = action.payload;
      state.isSyncing = false;
    },
    clearCartSyncError: (state) => {
      state.syncError = "";
    },
    openCart: (state) => {
      state.isCartOpen = true;
    },
    closeCart: (state) => {
      state.isCartOpen = false;
    },
  },
});

export const {
  hydrateCart,
  addToCart,
  updateQuantity,
  removeFromCart,
  clearCart,
  markServerCartReady,
  setCartSyncError,
  clearCartSyncError,
  openCart,
  closeCart,
} =
  cartSlice.actions;
export default cartSlice.reducer;