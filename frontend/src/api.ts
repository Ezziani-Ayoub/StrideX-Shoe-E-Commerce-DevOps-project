import type { Category, GenderFilter, OrderResponse, Product } from './types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export async function fetchCategories(): Promise<Category[]> {
  const res = await fetch(`${API_BASE}/api/categories`);
  if (!res.ok) throw new Error('Impossible de charger les catégories.');
  return res.json();
}

export async function fetchProducts(params: {
  category?: string;
  gender?: GenderFilter;
  search?: string;
  sort?: string;
}): Promise<Product[]> {
  const qs = new URLSearchParams();
  if (params.category && params.category !== 'all') qs.set('category', params.category);
  if (params.gender && params.gender !== 'all') qs.set('gender', params.gender);
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.sort) qs.set('sort', params.sort);
  const res = await fetch(`${API_BASE}/api/products?${qs.toString()}`);
  if (!res.ok) throw new Error('Impossible de charger les produits.');
  return res.json();
}

export async function submitOrder(payload: {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  items: { product_id: number; size: string; quantity: number }[];
}): Promise<OrderResponse> {
  const res = await fetch(`${API_BASE}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Erreur lors de la commande.' }));
    throw new Error(err.detail ?? 'Erreur lors de la commande.');
  }
  return res.json();
}
