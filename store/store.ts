import { configureStore } from "@reduxjs/toolkit";
import cartReducer from "./slices/cartslice";
import { cartSyncMiddleware } from "./middleware/cartSync";

export const store = configureStore({
  reducer: {
    cart: cartReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(cartSyncMiddleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;