import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getCart, requestProductReservation, releaseReservation } from '../../services/cartService';
import { logout } from '../auth/authSlice';

// Ibtisaam: the cart. The server is the source of truth, so the cart
// survives a page refresh and the stock really is held for 15 minutes.

export const fetchCart = createAsyncThunk('cart/fetchCart', async (_, { rejectWithValue }) => {
  try {
    return await getCart();
  } catch (error) {
    return rejectWithValue(error.message);
  }
});

export const reserveProduct = createAsyncThunk(
  'cart/reserveProduct',
  async ({ product, quantity = 1 }, { dispatch, rejectWithValue }) => {
    try {
      await requestProductReservation(product.id, quantity);
      return await dispatch(fetchCart()).unwrap();
    } catch (error) {
      return rejectWithValue(error.message || error);
    }
  },
  {
    // Ignore a second click while the first one is still running
    condition: ({ product }, { getState }) =>
      Boolean(product?.id) && getState().cart.reservationStatusByProduct[String(product.id)] !== 'pending',
  },
);

export const removeReservation = createAsyncThunk('cart/removeReservation', async (reservationId, { dispatch, rejectWithValue }) => {
  try {
    await releaseReservation(reservationId);
    return await dispatch(fetchCart()).unwrap();
  } catch (error) {
    return rejectWithValue(error.message || error);
  }
});

const emptyCart = { items: [], itemCount: 0, subtotal: 0, savings: 0 };

const initialState = {
  ...emptyCart,
  loaded: false,
  reservationStatusByProduct: {},
  reservationErrors: {},
  removing: {},
};

const applyServerCart = (state, cart) => {
  state.items = cart.items;
  state.itemCount = cart.itemCount;
  state.subtotal = cart.subtotal;
  state.savings = cart.savings;
  state.loaded = true;
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,

  reducers: {
    // After checkout the server has already emptied the cart
    clearCart: (state) => {
      Object.assign(state, emptyCart);
      state.reservationStatusByProduct = {};
      state.reservationErrors = {};
    },
    // A hold ran out while the page was open
    dropExpired: (state, action) => {
      const now = action.payload;
      state.items = state.items.filter((item) => Date.parse(item.expiresAt) > now);
      state.itemCount = state.items.reduce((n, i) => n + i.quantity, 0);
      state.subtotal = state.items.reduce((n, i) => n + i.lineTotal, 0);
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.fulfilled, (state, action) => applyServerCart(state, action.payload))

      .addCase(reserveProduct.pending, (state, action) => {
        const id = String(action.meta.arg.product.id);
        state.reservationStatusByProduct[id] = 'pending';
        delete state.reservationErrors[id];
      })
      .addCase(reserveProduct.fulfilled, (state, action) => {
        state.reservationStatusByProduct[String(action.meta.arg.product.id)] = 'success';
        applyServerCart(state, action.payload);
      })
      .addCase(reserveProduct.rejected, (state, action) => {
        if (action.meta.condition) return;
        const id = String(action.meta.arg.product.id);
        state.reservationStatusByProduct[id] = 'failed';
        state.reservationErrors[id] = action.payload || action.error.message;
      })

      .addCase(removeReservation.pending, (state, action) => {
        state.removing[action.meta.arg] = true;
      })
      .addCase(removeReservation.fulfilled, (state, action) => {
        delete state.removing[action.meta.arg];
        applyServerCart(state, action.payload);
      })
      .addCase(removeReservation.rejected, (state, action) => {
        delete state.removing[action.meta.arg];
      })

      .addCase(logout, () => initialState);
  },
});

export const { clearCart, dropExpired } = cartSlice.actions;

export const selectCartItems = (state) => state.cart.items;
export const selectCartItemCount = (state) => state.cart.itemCount;
export const selectCartSubtotal = (state) => state.cart.subtotal;
export const selectCartSavings = (state) => state.cart.savings;
export const selectIsProductReserving = (state, productId) => state.cart.reservationStatusByProduct[String(productId)] === 'pending';
export const selectIsProductReserved = (state, productId) => state.cart.items.some((item) => String(item.product.id) === String(productId));
export const selectReservationError = (state, productId) => state.cart.reservationErrors[String(productId)] || null;

export default cartSlice.reducer;
