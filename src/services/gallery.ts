import { SEEDED_GALLERY } from '../data/seed';
import { GalleryItem } from '../types';
import { apiRequest, subscribeServerTopic } from './api';

export function subscribeGallery(
  onData: (items: GalleryItem[]) => void,
  _onError?: (err: Error) => void
): () => void {
  const load = async () => {
    try {
      const items = await apiRequest<GalleryItem[]>('/api/gallery');
      onData(items);
    } catch {
      onData(SEEDED_GALLERY);
    }
  };

  void load();
  return subscribeServerTopic(['gallery'], () => {
    void load();
  });
}

export async function createGalleryItem(input: {
  imageUrl: string;
  imagePath: string;
  caption: string;
  order: number;
}): Promise<string> {
  const created = await apiRequest<GalleryItem>(
    '/api/gallery',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    true
  );
  return created.id;
}

export async function updateGalleryCaption(id: string, caption: string): Promise<void> {
  await apiRequest<GalleryItem>(
    `/api/gallery/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ caption }),
    },
    true
  );
}

export async function deleteGalleryItem(item: GalleryItem): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/gallery/${encodeURIComponent(item.id)}`,
    { method: 'DELETE' },
    true
  );
}

export async function reorderGalleryItems(orderedItems: GalleryItem[]): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    '/api/gallery/reorder',
    {
      method: 'POST',
      body: JSON.stringify({ ids: orderedItems.map((i) => i.id) }),
    },
    true
  );
}
