import { makeStore } from '../../app/store';
import { reserveProduct, removeReservation, selectCartItemCount, selectCartSubtotal, selectReservationError } from './cartSlice';
import { mockApi, sampleProducts } from '../../test/renderWithStore';

const cartWith = (quantity) => ({
  items: quantity
    ? [{ reservationId: 'r1', quantity, unitPrice: 120, lineTotal: 120 * quantity, expiresAt: new Date(Date.now() + 9e5).toISOString(), product: sampleProducts[0] }]
    : [],
  itemCount: quantity,
  subtotal: 120 * quantity,
  savings: 280 * quantity,
});

// Ibtisaam: Redux cart slice with createAsyncThunk
describe('cartSlice', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reserving a product puts the server cart into the store', async () => {
    vi.stubGlobal('fetch', mockApi({ 'POST /cart': { status: 201, body: {} }, 'GET /cart': { body: cartWith(1) } }));
    const store = makeStore();
    await store.dispatch(reserveProduct({ product: sampleProducts[0], quantity: 1 }));
    expect(selectCartItemCount(store.getState())).toBe(1);
    expect(selectCartSubtotal(store.getState())).toBe(120);
  });

  it('keeps the server message when a reservation is refused', async () => {
    vi.stubGlobal('fetch', mockApi({ 'POST /cart': { status: 400, body: { message: 'Only 0 left in stock.' } } }));
    const store = makeStore();
    await store.dispatch(reserveProduct({ product: sampleProducts[0], quantity: 1 }));
    expect(selectReservationError(store.getState(), 'p1')).toBe('Only 0 left in stock.');
    expect(selectCartItemCount(store.getState())).toBe(0);
  });

  it('removing a hold empties the cart', async () => {
    let held = 0;
    vi.stubGlobal('fetch', mockApi({
      'POST /cart': () => { held = 2; return { status: 201, body: {} }; },
      'DELETE /cart/r1': () => { held = 0; return { body: {} }; },
      'GET /cart': () => ({ body: cartWith(held) }),
    }));
    const store = makeStore();
    await store.dispatch(reserveProduct({ product: sampleProducts[0], quantity: 2 }));
    expect(selectCartItemCount(store.getState())).toBe(2);
    await store.dispatch(removeReservation('r1'));
    expect(selectCartItemCount(store.getState())).toBe(0);
  });
});
