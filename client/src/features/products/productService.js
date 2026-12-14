import { api } from '../../shared/lib/api';

export async function fetchProducts({ search = '', category = 'all', sort = 'ending' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (category && category !== 'all') params.set('category', category);
  if (sort) params.set('sort', sort);
  const data = await api(`/products?${params}`);
  return data.products;
}

export const fetchProduct = async (id) => (await api(`/products/${encodeURIComponent(id)}`)).product;
export const fetchCategories = async () => (await api('/categories')).categories;
