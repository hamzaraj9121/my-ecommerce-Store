import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  quantity: number;
  size: string;
  color: string;
  maxQuantity: number;
}

interface CartState {
  items: CartItem[];
  isCartOpen: boolean;
}

const initialState: CartState = {
  items: [],
  isCartOpen: false,
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    hydrateCart: (state, action: PayloadAction<CartItem[]>) => {
  state.items = action.payload;
},
    addToCart: (state, action: PayloadAction<CartItem>) => {
      const item = action.payload;
      if (!item.productId || !item.name || !item.slug || item.maxQuantity < 1) {
        return;
      }

      const existingItem = state.items.find(
        (cartItem) =>
          cartItem.productId === item.productId &&
          cartItem.size === item.size &&
          cartItem.color === item.color
      );

      if (existingItem) {
        existingItem.quantity = Math.min(
          existingItem.quantity + item.quantity,
          existingItem.maxQuantity
        );
        existingItem.maxQuantity = item.maxQuantity;
        existingItem.quantity = Math.min(
          existingItem.quantity + item.quantity,
          item.maxQuantity
        );
        return;
      }

      state.items.push({
        ...item,
        quantity: Math.min(item.quantity, item.maxQuantity),
      });
    },
    updateQuantity: (
      state,
      action: PayloadAction<{ productId: string; size: string; color: string; quantity: number }>
    ) => {
      const item = state.items.find(
        (cartItem) =>
          cartItem.productId === action.payload.productId &&
          cartItem.size === action.payload.size &&
          cartItem.color === action.payload.color
      );

      if (item) {
        item.quantity = Math.max(
          1,
          Math.min(action.payload.quantity, item.maxQuantity)
        );
      }
    },
    removeFromCart: (
      state,
      action: PayloadAction<{ productId: string; size: string; color: string }>
    ) => {
      state.items = state.items.filter(
        (item) =>
          item.productId !== action.payload.productId ||
          item.size !== action.payload.size ||
          item.color !== action.payload.color
      );
    },
    clearCart: (state) => {
      state.items = [];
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
  openCart,
  closeCart,
} =
  cartSlice.actions;
export default cartSlice.reducer;