import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  AuthenticatedRequest,
  claimFirstRunAdmin,
  getAuthConfigStatus,
  requireStaffAuth,
  verifySessionToken,
  verifyStaffLogin,
} from './server/auth.ts';
import { getLiveInstagramFeed } from './server/instagram.ts';
import {
  UPLOADS_DIR,
  deleteUploadedImage,
  loadStore,
  saveStore,
  saveUploadedImage,
} from './server/store.ts';
import {
  GalleryItem,
  InstagramEmbedItem,
  PRODUCT_CATEGORIES,
  Product,
  ServiceCategoryDoc,
  SiteSettings,
} from './src/types/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const IG_POST_OR_PROFILE_PATH = /^\/((p|reel|tv)\/[A-Za-z0-9_-]+|[A-Za-z0-9._]+)\/?$/;
const VALID_CATEGORIES = new Set<string>(PRODUCT_CATEGORIES);

function validateInstagramEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host !== 'instagram.com' && host !== 'www.instagram.com') return null;
    if (!IG_POST_OR_PROFILE_PATH.test(parsed.pathname)) return null;
    const cleanPath = parsed.pathname.endsWith('/') ? parsed.pathname : `${parsed.pathname}/`;
    return `https://www.instagram.com${cleanPath}`;
  } catch {
    return null;
  }
}

function isSafeImageRef(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8mb' }));

  // Ensure store & upload directories exist at startup
  loadStore();
  app.use('/uploads', express.static(UPLOADS_DIR));

  // --- SSE Real-Time Update Channel ---
  const sseClients = new Set<Response>();
  const broadcastUpdate = (topic: string) => {
    const msg = `data: ${JSON.stringify({ topic, ts: Date.now() })}\n\n`;
    sseClients.forEach((client) => {
      try {
        client.write(msg);
      } catch {
        sseClients.delete(client);
      }
    });
  };

  app.get('/api/events', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify({ topic: 'connected', ts: Date.now() })}\n\n`);
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  // --- Staff Authentication Routes ---
  app.get('/api/auth/status', (req: Request, res: Response) => {
    const cfg = getAuthConfigStatus();
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    const session = match ? verifySessionToken(match[1].trim()) : null;
    res.json({
      authenticated: Boolean(session),
      email: session?.email || null,
      envManaged: cfg.envManaged,
      needsSetup: cfg.needsSetup,
      configuredEmailHint: cfg.configuredEmailHint,
    });
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const session = claimFirstRunAdmin(email, password);
      res.status(201).json(session);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not create staff account.',
      });
    }
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const session = verifyStaffLogin(email, password);
      res.json(session);
    } catch (err) {
      res.status(401).json({
        error: err instanceof Error ? err.message : 'Incorrect email or password.',
      });
    }
  });

  // --- Image Upload Route (Staff Only) ---
  app.post('/api/uploads', requireStaffAuth, (req: AuthenticatedRequest, res: Response) => {
    try {
      const folder = typeof req.body?.folder === 'string' ? req.body.folder : '';
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : '';
      const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';
      const saved = saveUploadedImage({ folder, mimeType, dataBase64 });
      res.status(201).json(saved);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Image upload failed.',
      });
    }
  });

  // --- Products Routes ---
  app.get('/api/products', (_req: Request, res: Response) => {
    const store = loadStore();
    const visible = [...store.products]
      .filter((p) => p.visible)
      .sort((a, b) => a.order - b.order || b.createdAt - a.createdAt);
    res.json(visible);
  });

  app.get('/api/admin/products', requireStaffAuth, (_req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const sorted = [...store.products].sort(
      (a, b) => a.order - b.order || b.createdAt - a.createdAt
    );
    res.json(sorted);
  });

  app.post('/api/products', requireStaffAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const price = Number(body.price);
    const description =
      typeof body.description === 'string' ? body.description.trim().slice(0, 200) : '';
    const category =
      typeof body.category === 'string' && VALID_CATEGORIES.has(body.category)
        ? (body.category as Product['category'])
        : 'Other';
    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const imagePath = typeof body.imagePath === 'string' ? body.imagePath.trim() : '';

    if (!name || !isSafeImageRef(imageUrl) || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ error: 'Please provide a valid product name, photo, and price.' });
      return;
    }

    const store = loadStore();
    const now = Date.now();
    const product: Product = {
      id: `prod-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      price: Math.round(price),
      description,
      category,
      imageUrl,
      imagePath,
      visible: body.visible !== false,
      inStock: body.inStock !== false,
      order: store.products.length,
      createdAt: now,
      updatedAt: now,
    };

    saveStore({ ...store, products: [...store.products, product] });
    broadcastUpdate('products');
    res.status(201).json(product);
  });

  app.put('/api/products/:id', requireStaffAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id;
    const store = loadStore();
    const existing = store.products.find((p) => p.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const body = req.body || {};
    const nextName =
      typeof body.name === 'string' ? body.name.trim().slice(0, 120) : existing.name;
    const nextPrice =
      body.price !== undefined && Number.isFinite(Number(body.price)) && Number(body.price) >= 0
        ? Math.round(Number(body.price))
        : existing.price;
    const nextDesc =
      typeof body.description === 'string'
        ? body.description.trim().slice(0, 200)
        : existing.description;
    const nextCat =
      typeof body.category === 'string' && VALID_CATEGORIES.has(body.category)
        ? (body.category as Product['category'])
        : existing.category;
    const nextImgUrl =
      typeof body.imageUrl === 'string' && isSafeImageRef(body.imageUrl)
        ? body.imageUrl.trim()
        : existing.imageUrl;
    const nextImgPath =
      typeof body.imagePath === 'string' ? body.imagePath.trim() : existing.imagePath;

    if (!nextName) {
      res.status(400).json({ error: 'Product name cannot be empty.' });
      return;
    }

    const updated: Product = {
      ...existing,
      name: nextName,
      price: nextPrice,
      description: nextDesc,
      category: nextCat,
      imageUrl: nextImgUrl,
      imagePath: nextImgPath,
      visible: typeof body.visible === 'boolean' ? body.visible : existing.visible,
      inStock: typeof body.inStock === 'boolean' ? body.inStock : existing.inStock,
      isSample: false,
      updatedAt: Date.now(),
    };

    saveStore({
      ...store,
      products: store.products.map((p) => (p.id === id ? updated : p)),
    });
    broadcastUpdate('products');
    res.json(updated);
  });

  app.post(
    '/api/products/reorder',
    requireStaffAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
      const store = loadStore();
      const orderMap = new Map<string, number>();
      ids.forEach((id, idx) => orderMap.set(id, idx));

      const now = Date.now();
      const updated = store.products.map((p) =>
        orderMap.has(p.id)
          ? { ...p, order: orderMap.get(p.id)!, updatedAt: now }
          : p
      );
      saveStore({ ...store, products: updated });
      broadcastUpdate('products');
      res.json({ ok: true });
    }
  );

  app.delete('/api/products/:id', requireStaffAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id;
    const store = loadStore();
    const target = store.products.find((p) => p.id === id);
    if (!target) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    saveStore({
      ...store,
      products: store.products.filter((p) => p.id !== id),
    });
    deleteUploadedImage(target.imagePath);
    broadcastUpdate('products');
    res.json({ ok: true });
  });

  // --- Gallery Routes ---
  app.get('/api/gallery', (_req: Request, res: Response) => {
    const store = loadStore();
    const sorted = [...store.gallery].sort(
      (a, b) => a.order - b.order || b.createdAt - a.createdAt
    );
    res.json(sorted);
  });

  app.post('/api/gallery', requireStaffAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const imagePath = typeof body.imagePath === 'string' ? body.imagePath.trim() : '';
    const caption = typeof body.caption === 'string' ? body.caption.trim().slice(0, 140) : '';

    if (!isSafeImageRef(imageUrl)) {
      res.status(400).json({ error: 'Valid image URL is required.' });
      return;
    }

    const store = loadStore();
    const now = Date.now();
    const item: GalleryItem = {
      id: `gal-${now}-${Math.random().toString(36).slice(2, 6)}`,
      imageUrl,
      imagePath,
      caption,
      order: 0,
      createdAt: now,
    };
    const shifted = store.gallery.map((g) => ({ ...g, order: g.order + 1 }));
    saveStore({ ...store, gallery: [item, ...shifted] });
    broadcastUpdate('gallery');
    res.status(201).json(item);
  });

  app.put('/api/gallery/:id', requireStaffAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id;
    const caption =
      typeof req.body?.caption === 'string' ? req.body.caption.trim().slice(0, 140) : '';
    const store = loadStore();
    const found = store.gallery.find((g) => g.id === id);
    if (!found) {
      res.status(404).json({ error: 'Gallery photo not found.' });
      return;
    }
    const updated = { ...found, caption };
    saveStore({
      ...store,
      gallery: store.gallery.map((g) => (g.id === id ? updated : g)),
    });
    broadcastUpdate('gallery');
    res.json(updated);
  });

  app.post(
    '/api/gallery/reorder',
    requireStaffAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
      const store = loadStore();
      const orderMap = new Map<string, number>();
      ids.forEach((id, idx) => orderMap.set(id, idx));
      const baseTime = Date.now();
      const updated = store.gallery.map((g) =>
        orderMap.has(g.id)
          ? {
              ...g,
              order: orderMap.get(g.id)!,
              createdAt: baseTime - orderMap.get(g.id)! * 1000,
            }
          : g
      );
      saveStore({ ...store, gallery: updated });
      broadcastUpdate('gallery');
      res.json({ ok: true });
    }
  );

  app.delete('/api/gallery/:id', requireStaffAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id;
    const store = loadStore();
    const target = store.gallery.find((g) => g.id === id);
    if (!target) {
      res.status(404).json({ error: 'Gallery photo not found.' });
      return;
    }
    saveStore({
      ...store,
      gallery: store.gallery.filter((g) => g.id !== id),
    });
    deleteUploadedImage(target.imagePath);
    broadcastUpdate('gallery');
    res.json({ ok: true });
  });

  // --- Services Menu Routes ---
  app.get('/api/services', (_req: Request, res: Response) => {
    const store = loadStore();
    res.json([...store.services].sort((a, b) => a.order - b.order));
  });

  app.put('/api/services', requireStaffAuth, (req: AuthenticatedRequest, res: Response) => {
    const categories = Array.isArray(req.body?.categories)
      ? (req.body.categories as ServiceCategoryDoc[])
      : null;
    if (!categories || categories.length === 0) {
      res.status(400).json({ error: 'Invalid services list.' });
      return;
    }

    const sanitized: ServiceCategoryDoc[] = categories.map((cat, idx) => ({
      id: String(cat.id || `cat-${idx}`),
      tab: String(cat.tab || 'Services').slice(0, 60),
      order: Number.isFinite(Number(cat.order)) ? Number(cat.order) : idx + 1,
      groups: Array.isArray(cat.groups)
        ? cat.groups.map((grp, gIdx) => ({
            id: String(grp.id || `grp-${gIdx}`),
            title: String(grp.title || 'Treatments').slice(0, 80),
            items: Array.isArray(grp.items)
              ? grp.items.map((item, iIdx) => ({
                  id: String(item.id || `svc-${Date.now()}-${iIdx}`),
                  name: String(item.name || 'Treatment').slice(0, 120),
                  detail: item.detail ? String(item.detail).slice(0, 80) : undefined,
                  price: Math.max(0, Math.round(Number(item.price) || 0)),
                }))
              : [],
          }))
        : [],
    }));

    const store = loadStore();
    saveStore({ ...store, services: sanitized });
    broadcastUpdate('services');
    res.json(sanitized);
  });

  // --- Site Settings Routes ---
  app.get('/api/settings', (_req: Request, res: Response) => {
    const store = loadStore();
    res.json(store.settings);
  });

  app.put('/api/settings', requireStaffAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    const store = loadStore();
    const phones = Array.isArray(body.phones)
      ? body.phones.map((p: unknown) => String(p).trim()).filter(Boolean).slice(0, 4)
      : store.settings.phones;
    const heroImageUrl =
      typeof body.heroImageUrl === 'string'
        ? body.heroImageUrl === '' || isSafeImageRef(body.heroImageUrl)
          ? body.heroImageUrl
          : store.settings.heroImageUrl
        : store.settings.heroImageUrl;

    const nextSettings: SiteSettings = {
      phones: phones.length > 0 ? phones : store.settings.phones,
      whatsapp:
        typeof body.whatsapp === 'string' && body.whatsapp.replace(/\D/g, '')
          ? body.whatsapp.replace(/\D/g, '').slice(0, 20)
          : store.settings.whatsapp,
      hours:
        typeof body.hours === 'string' && body.hours.trim()
          ? body.hours.trim().slice(0, 120)
          : store.settings.hours,
      banner: typeof body.banner === 'string' ? body.banner.trim().slice(0, 120) : '',
      heroImageUrl,
      heroImagePath:
        typeof body.heroImagePath === 'string' ? body.heroImagePath.trim() : '',
      instagramEnabled:
        typeof body.instagramEnabled === 'boolean'
          ? body.instagramEnabled
          : store.settings.instagramEnabled,
      tiktokEnabled:
        typeof body.tiktokEnabled === 'boolean'
          ? body.tiktokEnabled
          : store.settings.tiktokEnabled,
      updatedAt: Date.now(),
    };

    saveStore({ ...store, settings: nextSettings });
    broadcastUpdate('settings');
    res.json(nextSettings);
  });

  // --- Staff-Pinned Instagram oEmbed Links ---
  app.get('/api/instagram-embeds', (_req: Request, res: Response) => {
    const store = loadStore();
    const sorted = [...store.instagramEmbeds].sort(
      (a, b) => a.order - b.order || b.createdAt - a.createdAt
    );
    res.json(sorted);
  });

  app.post(
    '/api/instagram-embeds',
    requireStaffAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
      const canonicalUrl = validateInstagramEmbedUrl(rawUrl);
      if (!canonicalUrl) {
        res.status(400).json({
          error:
            'Please paste a valid Instagram post (/p/...), Reel (/reel/...), or profile link.',
        });
        return;
      }

      const store = loadStore();
      if (store.instagramEmbeds.some((item) => item.url === canonicalUrl)) {
        res.status(409).json({ error: 'That Instagram link is already in your gallery.' });
        return;
      }

      const now = Date.now();
      const item: InstagramEmbedItem = {
        id: `ig-${now}-${Math.random().toString(36).slice(2, 6)}`,
        url: canonicalUrl,
        caption:
          typeof req.body?.caption === 'string' && req.body.caption.trim()
            ? req.body.caption.trim().slice(0, 100)
            : undefined,
        order: 0,
        createdAt: now,
      };
      const shifted = store.instagramEmbeds.map((it) => ({ ...it, order: it.order + 1 }));
      saveStore({ ...store, instagramEmbeds: [item, ...shifted] });
      broadcastUpdate('instagramEmbeds');
      res.status(201).json(item);
    }
  );

  app.post(
    '/api/instagram-embeds/reorder',
    requireStaffAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
      const store = loadStore();
      const orderMap = new Map<string, number>();
      ids.forEach((id, idx) => orderMap.set(id, idx));
      const base = Date.now();
      const updated = store.instagramEmbeds.map((item) =>
        orderMap.has(item.id)
          ? {
              ...item,
              order: orderMap.get(item.id)!,
              createdAt: base - orderMap.get(item.id)! * 1000,
            }
          : item
      );
      saveStore({ ...store, instagramEmbeds: updated });
      broadcastUpdate('instagramEmbeds');
      res.json({ ok: true });
    }
  );

  app.delete(
    '/api/instagram-embeds/:id',
    requireStaffAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const id = req.params.id;
      const store = loadStore();
      saveStore({
        ...store,
        instagramEmbeds: store.instagramEmbeds.filter((item) => item.id !== id),
      });
      broadcastUpdate('instagramEmbeds');
      res.json({ ok: true });
    }
  );

  // --- Live Instagram Graph API Feed (3x2 Grid) ---
  app.get('/api/instagram/feed', async (_req: Request, res: Response) => {
    const feed = await getLiveInstagramFeed(false);
    res.json(feed);
  });

  app.post(
    '/api/instagram/refresh',
    requireStaffAuth,
    async (_req: AuthenticatedRequest, res: Response) => {
      const feed = await getLiveInstagramFeed(true);
      broadcastUpdate('instagramFeed');
      res.json(feed);
    }
  );

  // --- Server-Side Instagram oEmbed API Proxy ---
  app.get('/api/instagram-oembed', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const canonicalUrl = validateInstagramEmbedUrl(rawUrl);

    if (!canonicalUrl) {
      res.status(400).json({
        error:
          'Please enter a valid Instagram post (/p/...), Reel (/reel/...), or profile URL.',
      });
      return;
    }

    const rawMaxWidth = Number(req.query.maxwidth);
    const maxWidth =
      Number.isFinite(rawMaxWidth) && rawMaxWidth >= 320 && rawMaxWidth <= 658
        ? Math.round(rawMaxWidth)
        : 420;

    const accessToken = process.env.META_OEMBED_ACCESS_TOKEN?.trim();
    if (!accessToken) {
      res.json({
        oembedActive: false,
        providerName: 'Instagram',
        canonicalUrl,
        width: maxWidth,
      });
      return;
    }

    try {
      const endpoint = new URL('https://graph.facebook.com/v27.0/instagram_oembed');
      endpoint.searchParams.set('url', canonicalUrl);
      endpoint.searchParams.set('omitscript', 'true');
      endpoint.searchParams.set('maxwidth', String(maxWidth));
      endpoint.searchParams.set(
        'fields',
        'version,provider_name,provider_url,type,width,author_name,title,thumbnail_url'
      );
      endpoint.searchParams.set('access_token', accessToken);

      const upstream = await fetch(endpoint.toString());
      if (!upstream.ok) {
        res.json({
          oembedActive: false,
          providerName: 'Instagram',
          canonicalUrl,
          width: maxWidth,
        });
        return;
      }

      const data = (await upstream.json()) as {
        provider_name?: string;
        author_name?: string;
        title?: string;
        thumbnail_url?: string;
        width?: number;
      };

      res.json({
        oembedActive: true,
        providerName: data.provider_name || 'Instagram',
        canonicalUrl,
        authorName: typeof data.author_name === 'string' ? data.author_name : undefined,
        title: typeof data.title === 'string' ? data.title.slice(0, 140) : undefined,
        thumbnailUrl:
          typeof data.thumbnail_url === 'string' && data.thumbnail_url.startsWith('https://')
            ? data.thumbnail_url
            : undefined,
        width: Number(data.width) || maxWidth,
      });
    } catch {
      res.json({
        oembedActive: false,
        providerName: 'Instagram',
        canonicalUrl,
        width: maxWidth,
      });
    }
  });

  if (!IS_PRODUCTION) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pretty Makeup Kigali server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
