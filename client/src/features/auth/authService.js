import { api } from '../../shared/lib/api';

export const login = (email, password) => api('/auth/login', { method: 'POST', body: { email, password } });
export const register = (details) => api('/auth/register', { method: 'POST', body: details });
export const fetchMe = () => api('/auth/me');
