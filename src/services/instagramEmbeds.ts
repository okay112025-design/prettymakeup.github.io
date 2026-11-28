import { InstagramEmbedItem } from '../types';
import { normalizeInstagramUrl } from '../utils/instagram';
import { apiRequest, subscribeServerTopic } from './api';

export interface OEmbedPreviewInfo {
  oembedActive: boolean;
  canonicalUrl: string;
  authorName?: string;
  title?: string;
  thumbnailUrl?: string;
}

export function subscribeInstagramEmbeds(
  onData: (items: InstagramEmbedItem[]) => void
): () => void {
  const load = async () => {
    try {
      const items = await apiRequest<InstagramEmbedItem[]>('/api/instagram-embeds');
      onData(items);
    } catch {
      onData([]);
    }
  };

  void load();
  return subscribeServerTopic(['instagramEmbeds'], () => {
    void load();
  });
}

export async function lookupInstagramOEmbed(url: string): Promise<OEmbedPreviewInfo> {
  const canonicalUrl = normalizeInstagramUrl(url);
  try {
    return await apiRequest<OEmbedPreviewInfo>(
      `/api/instagram-oembed?url=${encodeURIComponent(canonicalUrl)}&maxwidth=420`
    );
  } catch {
    return { oembedActive: false, canonicalUrl };
  }
}

export async function addInstagramEmbed(
  rawUrl: string,
  caption?: string
): Promise<InstagramEmbedItem> {
  const info = await lookupInstagramOEmbed(rawUrl);
  return apiRequest<InstagramEmbedItem>(
    '/api/instagram-embeds',
    {
      method: 'POST',
      body: JSON.stringify({
        url: info.canonicalUrl,
        caption: caption?.trim() || info.title || undefined,
      }),
    },
    true
  );
}

export async function deleteInstagramEmbed(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/instagram-embeds/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true
  );
}

export async function reorderInstagramEmbeds(
  ordered: InstagramEmbedItem[]
): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    '/api/instagram-embeds/reorder',
    {
      method: 'POST',
      body: JSON.stringify({ ids: ordered.map((i) => i.id) }),
    },
    true
  );
}
