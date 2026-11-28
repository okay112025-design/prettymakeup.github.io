import { SocialFeedItem } from '../types';
import { apiRequest, subscribeServerTopic } from './api';

export interface LiveInstagramPost {
  id: string;
  caption: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  imageUrl: string;
  permalink: string;
  timestamp: number;
}

export interface LiveInstagramFeedState {
  configured: boolean;
  items: LiveInstagramPost[];
  syncedAt: number | null;
  error?: string;
}

export function subscribeLiveInstagramFeed(
  onData: (state: LiveInstagramFeedState) => void
): () => void {
  const load = async () => {
    try {
      const feed = await apiRequest<LiveInstagramFeedState>('/api/instagram/feed');
      onData(feed);
    } catch {
      onData({ configured: false, items: [], syncedAt: null });
    }
  };

  void load();
  return subscribeServerTopic(['instagramFeed'], () => {
    void load();
  });
}

export async function triggerSocialFeedRefresh(): Promise<{
  instagramCount: number;
  message: string;
  configured: boolean;
}> {
  const res = await apiRequest<LiveInstagramFeedState>(
    '/api/instagram/refresh',
    { method: 'POST' },
    true
  );

  if (!res.configured) {
    return {
      configured: false,
      instagramCount: 0,
      message:
        'IG_ACCESS_TOKEN is not set on the server yet. Add IG_ACCESS_TOKEN in your environment secrets to fetch live Instagram posts.',
    };
  }

  if (res.error && res.items.length === 0) {
    return {
      configured: true,
      instagramCount: 0,
      message: res.error,
    };
  }

  return {
    configured: true,
    instagramCount: res.items.length,
    message: `Synced ${res.items.length} live Instagram post${res.items.length === 1 ? '' : 's'} from @prettymakeup_kigali.`,
  };
}

export function subscribeSocialFeed(
  onData: (items: SocialFeedItem[]) => void,
  _onError?: (err: Error) => void
): () => void {
  return subscribeLiveInstagramFeed((feed) => {
    const mapped: SocialFeedItem[] = feed.items.map((item) => ({
      id: item.id,
      source: 'instagram',
      imageUrl: item.imageUrl,
      link: item.permalink,
      caption: item.caption,
      postedAt: item.timestamp,
    }));
    onData(mapped);
  });
}
