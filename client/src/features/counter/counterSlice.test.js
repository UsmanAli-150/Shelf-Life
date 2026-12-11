import reducer, { increment, decrement, reset } from './counterSlice';

describe('counterSlice', () => {
  it('starts at 1 and counts up to the max', () => {
    let state = reducer(undefined, reset(3));
    expect(state).toEqual({ value: 1, max: 3 });
    state = reducer(state, increment());
    state = reducer(state, increment());
    state = reducer(state, increment()); // already at 3
    expect(state.value).toBe(3);
  });

  it('never goes below 1', () => {
    const state = reducer({ value: 1, max: 5 }, decrement());
    expect(state.value).toBe(1);
  });
});
