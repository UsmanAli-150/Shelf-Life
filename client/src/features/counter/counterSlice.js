import { createSlice } from '@reduxjs/toolkit';

// Week 10: a counter slice connected to the UI.
// It drives the quantity picker on the product page (1 up to max).
const counterSlice = createSlice({
  name: 'counter',
  initialState: { value: 1, max: 5 },
  reducers: {
    increment: (state) => {
      if (state.value < state.max) state.value += 1;
    },
    decrement: (state) => {
      if (state.value > 1) state.value -= 1;
    },
    reset: (state, action) => {
      state.value = 1;
      state.max = Math.max(1, action.payload ?? 5);
    },
  },
});

export const { increment, decrement, reset } = counterSlice.actions;
export const selectCount = (state) => state.counter.value;
export const selectCountMax = (state) => state.counter.max;
export default counterSlice.reducer;
