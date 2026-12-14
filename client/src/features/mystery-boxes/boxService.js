import { api } from '../../shared/lib/api';

export const fetchMysteryBoxes = async () => (await api('/mystery-boxes')).boxes;
export const buyMysteryBox = (id, paymentMethod) => api(`/mystery-boxes/${id}/buy`, { method: 'POST', body: { paymentMethod } });
