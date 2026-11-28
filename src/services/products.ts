import { SEEDED_PRODUCTS } from '../data/seed';
import { Product } from '../types';
import { apiRequest, subscribeServerTopic } from './api';

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;

export function subscribeProducts(
  options: { includeHidden: boolean },
  onData: (products: Product[]) => void,
  onError?: (err: Error) => void
): () => void {
  const endpoint = options.includeHidden ? '/api/admin/products' : '/api/products';

  const load = async () => {
    try {
      const items = await apiRequest<Product[]>(endpoint, {}, options.includeHidden);
      onData(items);
    } catch (err) {
      if (!options.includeHidden) {
        onData(SEEDED_PRODUCTS.filter((p) => p.visible));
        return;
      }
      onError?.(err instanceof Error ? err : new Error('Could not load products.'));
    }
  };

  void load();
  return subscribeServerTopic(['products'], () => {
    void load();
  });
}

export async function createProduct(input: ProductInput): Promise<string> {
  const created = await apiRequest<Product>(
    '/api/products',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    true
  );
  return created.id;
}

export async function updateProduct(
  id: string,
  updates: Partial<Omit<Product, 'id' | 'createdAt'>>
): Promise<void> {
  await apiRequest<Product>(
    `/api/products/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(updates),
    },
    true
  );
}

export async function deleteProduct(product: Product): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/products/${encodeURIComponent(product.id)}`,
    { method: 'DELETE' },
    true
  );
}

export async function reorderProducts(orderedProducts: Product[]): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    '/api/products/reorder',
    {
      method: 'POST',
      body: JSON.stringify({ ids: orderedProducts.map((p) => p.id) }),
    },
    true
  );
}
