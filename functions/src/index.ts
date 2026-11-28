import * as admin from 'firebase-admin';
import { logger } from 'firebase-functions';
import { defineSecret } from 'firebase-functions/params';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';

admin.initializeApp();

const db = admin.firestore();
const storage = admin.storage();

// Firebase Secret Manager secrets (configured via `firebase functions:secrets:set`)
const igAccessTokenSecret = defineSecret('IG_ACCESS_TOKEN');
const tiktokClientKeySecret = defineSecret('TIKTOK_CLIENT_KEY');
const tiktokClientSecretSecret = defineSecret('TIKTOK_CLIENT_SECRET');
const tiktokRefreshTokenSecret = defineSecret('TIKTOK_REFRESH_TOKEN');

interface NormalizedSocialItem {
  id: string;
  source: 'instagram' | 'tiktok';
  imageUrl: string;
  link: string;
  caption: string;
  postedAt: number;
}

interface InstagramMediaNode {
  id: string;
  caption?: string;
  media_type?: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp?: string;
}

interface TikTokVideoNode {
  id: string;
  title?: string;
  cover_image_url?: string;
  share_url?: string;
  create_time?: number;
}

/**
 * Downloads an external social image/thumbnail and re-hosts it in Firebase Storage
 * under `social/{source}/{id}.jpg` so expiring CDN links never break the site.
 */
async function rehostImageToStorage(
  sourceUrl: string,
  source: 'instagram' | 'tiktok',
  postId: string
): Promise<string> {
  const response = await fetch(sourceUrl);
  if (!response.ok) {
    throw new Error(`Image download failed (${response.status}) for ${source}:${postId}`);
  }

  const contentType = response.headers.get('content-type') || 'image/jpeg';
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const bucket = storage.bucket();
  const safeId = postId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filePath = `social/${source}/${safeId}.jpg`;
  const file = bucket.file(filePath);

  await file.save(buffer, {
    metadata: {
      contentType,
      cacheControl: 'public, max-age=86400',
    },
    resumable: false,
  });

  await file.makePublic();
  return `https://storage.googleapis.com/${bucket.name}/${filePath}`;
}

/**
 * Refreshes the long-lived Instagram token if stored in `_privateTokens/instagram`
 * and close to expiry, or falls back to the Secret Manager IG_ACCESS_TOKEN.
 */
async function getValidInstagramToken(): Promise<string | null> {
  const tokenDocRef = db.collection('_privateTokens').doc('instagram');
  const snap = await tokenDocRef.get();
  const stored = snap.exists ? snap.data() : null;

  let accessToken = (stored?.accessToken as string | undefined) || igAccessTokenSecret.value();
  if (!accessToken) return null;

  const expiresAt = Number(stored?.expiresAt || 0);
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

  // Refresh if token expires within 7 days or has not yet been mirrored to Firestore
  if (!expiresAt || expiresAt - Date.now() < sevenDaysMs) {
    try {
      const refreshUrl = new URL('https://graph.instagram.com/refresh_access_token');
      refreshUrl.searchParams.set('grant_type', 'ig_refresh_token');
      refreshUrl.searchParams.set('access_token', accessToken);

      const res = await fetch(refreshUrl.toString());
      if (res.ok) {
        const json = (await res.json()) as {
          access_token?: string;
          expires_in?: number;
        };
        if (json.access_token) {
          accessToken = json.access_token;
          const nextExpiry = Date.now() + Number(json.expires_in || 5184000) * 1000;
          await tokenDocRef.set(
            {
              accessToken,
              expiresAt: nextExpiry,
              updatedAt: Date.now(),
            },
            { merge: true }
          );
        }
      } else {
        logger.warn('Instagram token refresh returned non-200 status', { status: res.status });
      }
    } catch (err) {
      logger.warn('Instagram token refresh failed; continuing with existing token', err);
    }
  }

  return accessToken;
}

async function fetchInstagramPosts(): Promise<NormalizedSocialItem[]> {
  const token = await getValidInstagramToken();
  if (!token) {
    logger.info('Instagram token not configured; skipping Instagram sync.');
    return [];
  }

  const endpoint = new URL('https://graph.instagram.com/me/media');
  endpoint.searchParams.set(
    'fields',
    'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp'
  );
  endpoint.searchParams.set('limit', '12');
  endpoint.searchParams.set('access_token', token);

  const res = await fetch(endpoint.toString());
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Instagram Graph API failed (${res.status}): ${body}`);
  }

  const payload = (await res.json()) as { data?: InstagramMediaNode[] };
  const mediaList = Array.isArray(payload.data) ? payload.data.slice(0, 12) : [];

  const normalized: NormalizedSocialItem[] = [];
  for (const item of mediaList) {
    const rawImage =
      item.media_type === 'VIDEO'
        ? item.thumbnail_url || item.media_url
        : item.media_url || item.thumbnail_url;

    if (!rawImage || !item.permalink) continue;

    try {
      const rehostedUrl = await rehostImageToStorage(rawImage, 'instagram', item.id);
      normalized.push({
        id: `ig_${item.id}`,
        source: 'instagram',
        imageUrl: rehostedUrl,
        link: item.permalink,
        caption: (item.caption || '').slice(0, 140),
        postedAt: item.timestamp ? new Date(item.timestamp).getTime() : Date.now(),
      });
    } catch (err) {
      logger.warn(`Failed to rehost Instagram media ${item.id}`, err);
    }
  }

  return normalized;
}

/**
 * Renews TikTok Display API access token using the stored refresh_token
 * (or initial secret) and saves the rotated refresh_token back to `_privateTokens/tiktok`.
 */
async function getValidTikTokToken(): Promise<string | null> {
  const clientKey = tiktokClientKeySecret.value();
  const clientSecret = tiktokClientSecretSecret.value();
  if (!clientKey || !clientSecret) {
    logger.info('TikTok client credentials not configured; skipping TikTok sync.');
    return null;
  }

  const tokenDocRef = db.collection('_privateTokens').doc('tiktok');
  const snap = await tokenDocRef.get();
  const stored = snap.exists ? snap.data() : null;

  const currentRefreshToken =
    (stored?.refreshToken as string | undefined) || tiktokRefreshTokenSecret.value();
  const currentAccessToken = stored?.accessToken as string | undefined;
  const expiresAt = Number(stored?.expiresAt || 0);

  if (currentAccessToken && expiresAt - Date.now() > 10 * 60 * 1000) {
    return currentAccessToken;
  }

  if (!currentRefreshToken) {
    logger.info('TikTok refresh token missing; skipping TikTok sync.');
    return null;
  }

  const body = new URLSearchParams({
    client_key: clientKey,
    client_secret: clientSecret,
    grant_type: 'refresh_token',
    refresh_token: currentRefreshToken,
  });

  const res = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`TikTok token refresh failed (${res.status}): ${text}`);
  }

  const json = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };

  if (!json.access_token) {
    throw new Error('TikTok token refresh did not return access_token');
  }

  await tokenDocRef.set(
    {
      accessToken: json.access_token,
      refreshToken: json.refresh_token || currentRefreshToken,
      expiresAt: Date.now() + Number(json.expires_in || 86400) * 1000,
      updatedAt: Date.now(),
    },
    { merge: true }
  );

  return json.access_token;
}

async function fetchTikTokVideos(): Promise<NormalizedSocialItem[]> {
  const token = await getValidTikTokToken();
  if (!token) return [];

  const res = await fetch(
    'https://open.tiktokapis.com/v2/video/list/?fields=id,title,cover_image_url,share_url,create_time',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ max_count: 12 }),
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`TikTok video list API failed (${res.status}): ${text}`);
  }

  const payload = (await res.json()) as {
    data?: { videos?: TikTokVideoNode[] };
  };
  const videos = Array.isArray(payload.data?.videos)
    ? payload.data.videos.slice(0, 12)
    : [];

  const normalized: NormalizedSocialItem[] = [];
  for (const video of videos) {
    if (!video.cover_image_url || !video.share_url) continue;
    try {
      const rehostedUrl = await rehostImageToStorage(
        video.cover_image_url,
        'tiktok',
        video.id
      );
      normalized.push({
        id: `tt_${video.id}`,
        source: 'tiktok',
        imageUrl: rehostedUrl,
        link: video.share_url,
        caption: (video.title || '').slice(0, 140),
        postedAt: video.create_time ? video.create_time * 1000 : Date.now(),
      });
    } catch (err) {
      logger.warn(`Failed to rehost TikTok cover ${video.id}`, err);
    }
  }

  return normalized;
}

async function replaceSourceItems(
  source: 'instagram' | 'tiktok',
  items: NormalizedSocialItem[]
): Promise<void> {
  if (items.length === 0) return;

  const existingSnap = await db
    .collection('socialFeed')
    .where('source', '==', source)
    .get();

  const batch = db.batch();
  const nextIds = new Set(items.map((i) => i.id));

  existingSnap.docs.forEach((docSnap) => {
    if (!nextIds.has(docSnap.id)) {
      batch.delete(docSnap.ref);
    }
  });

  items.forEach((item) => {
    batch.set(db.collection('socialFeed').doc(item.id), item);
  });

  await batch.commit();
}

async function runSyncPipeline(): Promise<{
  instagramCount: number;
  tiktokCount: number;
  message: string;
}> {
  let instagramCount = 0;
  let tiktokCount = 0;
  const notes: string[] = [];

  try {
    const igItems = await fetchInstagramPosts();
    if (igItems.length > 0) {
      await replaceSourceItems('instagram', igItems);
      instagramCount = igItems.length;
    } else {
      notes.push('Instagram skipped or returned 0 items (kept existing feed)');
    }
  } catch (err) {
    logger.error('Instagram sync error (kept last good feed)', err);
    notes.push('Instagram sync error (kept existing feed)');
  }

  try {
    const ttItems = await fetchTikTokVideos();
    if (ttItems.length > 0) {
      await replaceSourceItems('tiktok', ttItems);
      tiktokCount = ttItems.length;
    } else {
      notes.push('TikTok skipped or returned 0 items (kept existing feed)');
    }
  } catch (err) {
    logger.error('TikTok sync error (kept last good feed)', err);
    notes.push('TikTok sync error (kept existing feed)');
  }

  const message =
    notes.length === 0
      ? `Synced ${instagramCount} Instagram posts and ${tiktokCount} TikTok videos.`
      : `Synced ${instagramCount} Instagram & ${tiktokCount} TikTok items. ${notes.join('. ')}.`;

  return { instagramCount, tiktokCount, message };
}

const SHARED_SECRETS = [
  igAccessTokenSecret,
  tiktokClientKeySecret,
  tiktokClientSecretSecret,
  tiktokRefreshTokenSecret,
];

// Scheduled every 6 hours
export const syncSocialFeed = onSchedule(
  {
    schedule: 'every 6 hours',
    timeoutSeconds: 180,
    secrets: SHARED_SECRETS,
  },
  async () => {
    const result = await runSyncPipeline();
    logger.info('Scheduled social feed sync complete', result);
  }
);

// Callable from Admin Panel ("Refresh now" button)
export const refreshSocialFeed = onCall(
  {
    timeoutSeconds: 180,
    secrets: SHARED_SECRETS,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Please sign in as staff first.');
    }
    return runSyncPipeline();
  }
);
