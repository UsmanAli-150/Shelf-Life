import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Checkout from './Checkout';
import Login from '../../auth/pages/Login';
import { renderWithStore, mockApi, sampleProducts } from '../../../test/renderWithStore';

// Security checks from the code review: no card/CVC/phone fields, and no demo passwords in the UI.
const cart = {
  items: [{ reservationId: 'r1', quantity: 1, unitPrice: 120, lineTotal: 120, expiresAt: new Date(Date.now() + 600000).toISOString(), product: sampleProducts[0] }],
  itemCount: 1,
  subtotal: 120,
  savings: 280,
};

describe('Mock checkout', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('never asks for a card number, expiry, CVC or phone number, for any payment method', async () => {
    vi.stubGlobal('fetch', mockApi({ 'GET /cart': { body: cart } }));
    renderWithStore(<Checkout />, { route: '/checkout' });

    await screen.findByText(/Order Summary/i);
    for (const method of [/Card \(demo\)/, /JazzCash \(demo\)/, /EasyPaisa \(demo\)/, /Pay at pickup/]) {
      await userEvent.click(screen.getByRole('radio', { name: method }));
      expect(screen.queryByLabelText(/card number/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/cvc/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/expiry/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/mobile number/i)).not.toBeInTheDocument();
      expect(screen.queryByPlaceholderText(/4242|MM\/YY|03001234567/)).not.toBeInTheDocument();
    }
  });

  it('tells the user it is a demo and sends only the payment method to the server', async () => {
    const fetchMock = mockApi({
      'GET /cart': { body: cart },
      'POST /checkout': { body: { order: { id: 'o1', code: 'SL-1', total: 120, pickupCode: '1234', items: [] } } },
    });
    vi.stubGlobal('fetch', fetchMock);
    renderWithStore(<Checkout />, { route: '/checkout' });

    await screen.findByText(/Order Summary/i);
    expect(screen.getByText(/Never type real payment details/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Pay Rs/ }));

    const post = fetchMock.mock.calls.find(([url, options]) => String(url).endsWith('/checkout') && options?.method === 'POST');
    expect(post).toBeTruthy();
    expect(JSON.parse(post[1].body)).toEqual({ paymentMethod: 'card' });
  });
});

describe('Login page', () => {
  it('has no "demo account" button and no ready-made passwords', () => {
    renderWithStore(<Login />, { route: '/login' });
    expect(screen.queryByRole('button', { name: /demo/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveValue('');
    expect(screen.getByLabelText('Email Address')).toHaveValue('');
  });
});
