import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { UPLOADS_DIR } from './store.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IG_CACHE_DIR = path.resolve(UPLOADS_DIR, 'instagram');
const IG_CACHE_FILE = path.resolve(__dirname, '..', 'data', 'instagram-cache.json');

export interface LiveInstagramPost {
  id: string;
  caption: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  imageUrl: string;
  permalink: string;
  timestamp: number;
}

export interface InstagramFeedResponse {
  configured: boolean;
  items: LiveInstagramPost[];
  syncedAt: number | null;
  error?: string;
}

interface InstagramMediaApiNode {
  id?: string;
  caption?: string;
  media_type?: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp?: string;
}

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
let memoryCache: InstagramFeedResponse | null = null;

function readDiskCache(): InstagramFeedResponse | null {
  try {
    if (!fs.existsSync(IG_CACHE_FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(IG_CACHE_FILE, 'utf8')) as InstagramFeedResponse;
    if (Array.isArray(parsed.items)) return parsed;
    return null;
  } catch {
    return null;
  }
}

function writeDiskCache(data: InstagramFeedResponse): void {
  try {
    fs.mkdirSync(path.dirname(IG_CACHE_FILE), { recursive: true });
    fs.writeFileSync(IG_CACHE_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // Non-fatal cache write error
  }
}

async function cacheInstagramImageLocally(
  remoteUrl: string,
  postId: string
): Promise<string> {
  const parsed = new URL(remoteUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error('Unexpected non-HTTPS Instagram media URL');
  }

  fs.mkdirSync(IG_CACHE_DIR, { recursive: true });
  const safeId = postId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `${safeId}.jpg`;
  const targetPath = path.resolve(IG_CACHE_DIR, fileName);

  if (!targetPath.startsWith(IG_CACHE_DIR + path.sep)) {
    throw new Error('Invalid cache path');
  }

  const res = await fetch(remoteUrl);
  if (!res.ok) {
    throw new Error(`Image fetch returned ${res.status}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  fs.writeFileSync(targetPath, Buffer.from(arrayBuffer));
  return `/uploads/instagram/${fileName}`;
}

export async function getLiveInstagramFeed(
  forceRefresh = false
): Promise<InstagramFeedResponse> {
  const token = process.env.IG_ACCESS_TOKEN?.trim();

  if (!token) {
    return {
      configured: false,
      items: [],
      syncedAt: null,
    };
  }

  if (
    !forceRefresh &&
    memoryCache &&
    memoryCache.configured &&
    memoryCache.syncedAt &&
    Date.now() - memoryCache.syncedAt < CACHE_TTL_MS
  ) {
    return memoryCache;
  }

  try {
    const endpoint = new URL('https://graph.instagram.com/me/media');
    endpoint.searchParams.set(
      'fields',
      'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp'
    );
    endpoint.searchParams.set('limit', '6');
    endpoint.searchParams.set('access_token', token);

    const apiRes = await fetch(endpoint.toString());
    if (!apiRes.ok) {
      const errText = await apiRes.text();
      throw new Error(`Instagram API returned ${apiRes.status}: ${errText.slice(0, 160)}`);
    }

    const payload = (await apiRes.json()) as { data?: InstagramMediaApiNode[] };
    const nodes = Array.isArray(payload.data) ? payload.data.slice(0, 6) : [];

    const items: LiveInstagramPost[] = [];
    for (const node of nodes) {
      if (!node.id || !node.permalink) continue;
      const rawImage =
        node.media_type === 'VIDEO'
          ? node.thumbnail_url || node.media_url
          : node.media_url || node.thumbnail_url;
      if (!rawImage) continue;

      let localImageUrl = rawImage;
      try {
        localImageUrl = await cacheInstagramImageLocally(rawImage, node.id);
      } catch {
        // Fall back to direct URL if caching failed
      }

      items.push({
        id: node.id,
        caption: (node.caption || '').slice(0, 140),
        mediaType: node.media_type || 'IMAGE',
        imageUrl: localImageUrl,
        permalink: node.permalink,
        timestamp: node.timestamp ? new Date(node.timestamp).getTime() : Date.now(),
      });
    }

    const result: InstagramFeedResponse = {
      configured: true,
      items,
      syncedAt: Date.now(),
    };

    memoryCache = result;
    writeDiskCache(result);
    return result;
  } catch (err) {
    const previous = memoryCache || readDiskCache();
    const errorMessage =
      err instanceof Error
        ? err.message
        : 'Could not fetch Instagram posts right now.';
    if (previous && previous.items.length > 0) {
      return {
        ...previous,
        configured: true,
        error: errorMessage,
      };
    }
    return {
      configured: true,
      items: [],
      syncedAt: null,
      error: errorMessage,
    };
  }
}
