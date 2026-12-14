import { api } from '../../shared/lib/api';

export const fetchOwnerProducts = async () => (await api('/owner/products')).products;
export const createOwnerProduct = async (product) => (await api('/owner/products', { method: 'POST', body: product })).product;
export const updateOwnerProduct = async (id, product) => (await api(`/owner/products/${id}`, { method: 'PUT', body: product })).product;
export const deleteOwnerProduct = (id) => api(`/owner/products/${id}`, { method: 'DELETE' });

export const fetchOwnerBoxes = async () => (await api('/owner/mystery-boxes')).boxes;
export const createOwnerBox = async (box) => (await api('/owner/mystery-boxes', { method: 'POST', body: box })).mysteryBox;
export const deleteOwnerBox = (id) => api(`/owner/mystery-boxes/${id}`, { method: 'DELETE' });

export const fetchOwnerAnalytics = () => api('/owner/analytics');
export const fetchOwnerOrders = async () => (await api('/owner/orders')).items;
