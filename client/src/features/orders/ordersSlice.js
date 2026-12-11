import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fetchCustomerOrders, submitCustomerOrder } from '../../services/orderService';
import { clearCart } from '../cart/cartSlice';
import { logout } from '../auth/authSlice';

export const fetchOrders = createAsyncThunk('orders/fetchOrders', async (_, { rejectWithValue }) => {
  try {
    return await fetchCustomerOrders();
  } catch (error) {
    return rejectWithValue(error.message);
  }
});

// Checkout: the server charges the mock payment, creates the order and empties the cart
export const createOrder = createAsyncThunk('orders/createOrder', async (orderData, { dispatch, rejectWithValue }) => {
  try {
    const order = await submitCustomerOrder(orderData);
    dispatch(clearCart());
    return order;
  } catch (error) {
    return rejectWithValue(error.message);
  }
});

const initialState = { items: [], loading: false, loaded: false, submitting: false, error: null };

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    orderAdded: (state, action) => {
      state.items.unshift(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.loaded = true;
        state.items = action.payload;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Unable to load orders.';
      })
      .addCase(createOrder.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createOrder.fulfilled, (state, action) => {
        state.submitting = false;
        state.items.unshift(action.payload);
      })
      .addCase(createOrder.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload || 'Order creation failed.';
      })
      .addCase(logout, () => initialState);
  },
});

export const { orderAdded } = ordersSlice.actions;
export const selectOrders = (state) => state.orders.items;
export const selectOrdersLoading = (state) => state.orders.loading;

export default ordersSlice.reducer;
