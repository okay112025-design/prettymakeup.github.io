declare global {
  interface Window {
    instgrm?: {
      Embeds?: {
        process: () => void;
      };
    };
  }
}

const IG_PATH_REGEX = /^\/((p|reel|tv)\/[A-Za-z0-9_-]+|[A-Za-z0-9._]+)\/?$/;
const RESERVED_IG_PATHS = new Set([
  '/explore/',
  '/accounts/',
  '/direct/',
  '/stories/',
  '/reels/',
]);

/**
 * Validates and normalizes an Instagram Post (/p/...), Reel (/reel/...),
 * or Profile (/{username}/) URL for embedding.
 */
export function normalizeInstagramUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Please paste an Instagram post, Reel, or profile link.');
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error('That does not look like a valid web link.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Only secure https:// Instagram links are supported.');
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'instagram.com' && host !== 'www.instagram.com') {
    throw new Error('Please paste a link from instagram.com (post, Reel, or profile).');
  }

  const cleanPath = parsed.pathname.endsWith('/') ? parsed.pathname : `${parsed.pathname}/`;
  if (!IG_PATH_REGEX.test(cleanPath) || RESERVED_IG_PATHS.has(cleanPath.toLowerCase())) {
    throw new Error(
      'Supported links: instagram.com/p/..., instagram.com/reel/..., or instagram.com/username.'
    );
  }

  return `https://www.instagram.com${cleanPath}`;
}

export function getInstagramUrlKind(url: string): 'post' | 'reel' | 'profile' {
  if (url.includes('/reel/')) return 'reel';
  if (url.includes('/p/') || url.includes('/tv/')) return 'post';
  return 'profile';
}

let embedScriptPromise: Promise<void> | null = null;

/**
 * Loads Instagram's official embed.js once (respecting omitscript=true workflow)
 * and calls window.instgrm.Embeds.process() to render blockquote embeds.
 */
export function processInstagramEmbeds(): void {
  if (typeof window === 'undefined') return;

  if (window.instgrm?.Embeds?.process) {
    window.instgrm.Embeds.process();
    return;
  }

  if (!embedScriptPromise) {
    embedScriptPromise = new Promise<void>((resolve) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://www.instagram.com/embed.js"]'
      );
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://www.instagram.com/embed.js';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => resolve();
      document.body.appendChild(script);
    });
  }

  void embedScriptPromise.then(() => {
    window.instgrm?.Embeds?.process?.();
  });
}
