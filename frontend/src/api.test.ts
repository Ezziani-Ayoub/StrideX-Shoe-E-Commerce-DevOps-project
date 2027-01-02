import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCategories, fetchProducts, submitOrder } from './api';

function mockFetch(body: unknown, ok = true) {
  const mock = vi.fn().mockResolvedValue({ ok, json: async () => body });
  vi.stubGlobal('fetch', mock);
  return mock;
}

const order = {
  customer_name: 'Salma Idrissi',
  customer_email: 'salma@example.com',
  customer_phone: '0612345678',
  shipping_address: '45 Rue Zerktouni, Casablanca',
  items: [{ product_id: 1, size: '40', quantity: 1 }],
};

afterEach(() => vi.unstubAllGlobals());

describe('api client', () => {
  it('only sends the filters that are set', async () => {
    const mock = mockFetch([]);
    await fetchProducts({ category: 'all', gender: 'women', search: '  bottes ', sort: 'rating' });
    expect(mock).toHaveBeenCalledWith('/api/products?gender=women&search=bottes&sort=rating');
  });

  it('throws when the catalogue is unavailable', async () => {
    mockFetch({}, false);
    await expect(fetchCategories()).rejects.toThrow('Impossible de charger les catégories.');
  });

  it('posts the order as JSON', async () => {
    const mock = mockFetch({ id: 1 });
    await submitOrder(order);
    const [url, init] = mock.mock.calls[0];
    expect(url).toBe('/api/orders');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual(order);
  });

  it('shows the API error message when the order is refused', async () => {
    mockFetch({ detail: 'Stock insuffisant pour Chelsea' }, false);
    await expect(submitOrder(order)).rejects.toThrow('Stock insuffisant pour Chelsea');
  });
});
