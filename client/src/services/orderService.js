import { api } from './api';

export const fetchCustomerOrders = async () => (await api('/orders')).orders;
export const submitCustomerOrder = async ({ paymentMethod }) => (await api('/checkout', { method: 'POST', body: { paymentMethod } })).order;
