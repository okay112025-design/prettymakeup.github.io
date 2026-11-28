export function resolveAssetUrl(url: string): string {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  if (url.startsWith(normalizedBase) && normalizedBase !== '/') {
    return url;
  }
  const cleanPath = url.startsWith('/') ? url.slice(1) : url;
  return `${normalizedBase}${cleanPath}`;
}
