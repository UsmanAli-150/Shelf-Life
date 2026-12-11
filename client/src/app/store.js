import { configureStore } from '@reduxjs/toolkit';

import cartReducer from '../features/cart/cartSlice';
import authReducer from '../features/auth/authSlice';
import ordersReducer from '../features/orders/ordersSlice';
import productsReducer from '../features/products/productsSlice';
import counterReducer from '../features/counter/counterSlice';

export const reducer = {
  cart: cartReducer,
  auth: authReducer,
  orders: ordersReducer,
  products: productsReducer,
  counter: counterReducer,
};

export const makeStore = (preloadedState) => configureStore({ reducer, preloadedState });

export const store = makeStore();
