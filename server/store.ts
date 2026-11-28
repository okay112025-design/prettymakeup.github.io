import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  DEFAULT_SETTINGS,
  SEEDED_GALLERY,
  SEEDED_PRODUCTS,
} from '../src/data/seed.ts';
import { SEEDED_SERVICES } from '../src/data/services.ts';
import {
  GalleryItem,
  InstagramEmbedItem,
  Product,
  ServiceCategoryDoc,
  SiteSettings,
} from '../src/types/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

export const DATA_DIR = path.resolve(ROOT_DIR, 'data');
export const STORE_FILE = path.resolve(DATA_DIR, 'store.json');
export const UPLOADS_DIR = path.resolve(ROOT_DIR, 'public', 'uploads');

export interface ServerStoreData {
  products: Product[];
  gallery: GalleryItem[];
  services: ServiceCategoryDoc[];
  settings: SiteSettings;
  instagramEmbeds: InstagramEmbedItem[];
}

function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  for (const folder of ['products', 'gallery', 'hero', 'instagram']) {
    fs.mkdirSync(path.resolve(UPLOADS_DIR, folder), { recursive: true });
  }
}

function defaultStoreData(): ServerStoreData {
  return {
    products: SEEDED_PRODUCTS,
    gallery: SEEDED_GALLERY,
    services: SEEDED_SERVICES,
    settings: DEFAULT_SETTINGS,
    instagramEmbeds: [],
  };
}

let cachedStore: ServerStoreData | null = null;

export function loadStore(): ServerStoreData {
  if (cachedStore) return cachedStore;
  ensureDirs();

  if (!fs.existsSync(STORE_FILE)) {
    const initial = defaultStoreData();
    saveStore(initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ServerStoreData>;
    cachedStore = {
      products: Array.isArray(parsed.products) ? parsed.products : SEEDED_PRODUCTS,
      gallery: Array.isArray(parsed.gallery) ? parsed.gallery : SEEDED_GALLERY,
      services:
        Array.isArray(parsed.services) && parsed.services.length > 0
          ? parsed.services
          : SEEDED_SERVICES,
      settings: parsed.settings
        ? { ...DEFAULT_SETTINGS, ...parsed.settings }
        : DEFAULT_SETTINGS,
      instagramEmbeds: Array.isArray(parsed.instagramEmbeds)
        ? parsed.instagramEmbeds
        : [],
    };
    return cachedStore;
  } catch {
    const initial = defaultStoreData();
    saveStore(initial);
    return initial;
  }
}

export function saveStore(next: ServerStoreData): void {
  ensureDirs();
  cachedStore = next;
  const tmpFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

const ALLOWED_FOLDERS = new Set(['products', 'gallery', 'hero']);
const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function saveUploadedImage(params: {
  folder: string;
  mimeType: string;
  dataBase64: string;
}): { url: string; path: string } {
  ensureDirs();
  if (!ALLOWED_FOLDERS.has(params.folder)) {
    throw new Error('Invalid upload folder.');
  }

  const ext = ALLOWED_MIME_TO_EXT[params.mimeType.toLowerCase()];
  if (!ext) {
    throw new Error('Only JPG, PNG, or WebP images are allowed.');
  }

  const cleanBase64 = params.dataBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error('Image must be non-empty and under 5 MB.');
  }

  const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const folderDir = path.resolve(UPLOADS_DIR, params.folder);
  const targetPath = path.resolve(folderDir, fileName);

  // Strict path boundary check
  if (!targetPath.startsWith(folderDir + path.sep)) {
    throw new Error('Invalid file path.');
  }

  fs.writeFileSync(targetPath, buffer);
  const relativePath = `uploads/${params.folder}/${fileName}`;
  return {
    url: `/${relativePath}`,
    path: relativePath,
  };
}

export function deleteUploadedImage(relativePath?: string): void {
  if (!relativePath || !relativePath.startsWith('uploads/')) return;
  const targetPath = path.resolve(ROOT_DIR, 'public', relativePath);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) return;
  try {
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
  } catch {
    // Ignore file delete errors
  }
}
