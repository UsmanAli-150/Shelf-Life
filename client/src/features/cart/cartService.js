import { api } from '../../shared/lib/api';

// The cart lives on the server: every line is a 15-minute stock reservation.
export const getCart = () => api('/cart');
export const requestProductReservation = (productId, quantity = 1) => api('/cart', { method: 'POST', body: { productId, quantity } });
export const releaseReservation = (reservationId) => api(`/cart/${reservationId}`, { method: 'DELETE' });
