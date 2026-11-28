export type ProductCategory =
  | 'Makeup'
  | 'Skin care'
  | 'Lashes'
  | 'Nails'
  | 'Hair'
  | 'Tools & brushes'
  | 'Other';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Makeup',
  'Skin care',
  'Lashes',
  'Nails',
  'Hair',
  'Tools & brushes',
  'Other',
];

export interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  category: ProductCategory;
  imageUrl: string;
  imagePath: string;
  visible: boolean;
  inStock: boolean;
  order: number;
  isSample?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface GalleryItem {
  id: string;
  imageUrl: string;
  imagePath: string;
  caption: string;
  order: number;
  createdAt: number;
}

export interface SocialFeedItem {
  id: string;
  source: 'instagram' | 'tiktok';
  imageUrl: string;
  link: string;
  caption: string;
  postedAt: number;
}

export interface InstagramEmbedItem {
  id: string;
  url: string;
  caption?: string;
  order: number;
  createdAt: number;
}

export interface ServiceItem {
  id: string;
  name: string;
  detail?: string;
  price: number; // 0 means "Ask for price"
}

export interface ServiceGroup {
  id: string;
  title: string;
  items: ServiceItem[];
}

export interface ServiceCategoryDoc {
  id: string;
  tab: string;
  order: number;
  groups: ServiceGroup[];
}

export interface SiteSettings {
  phones: string[];
  whatsapp: string;
  hours: string;
  banner: string;
  heroImageUrl: string;
  heroImagePath?: string;
  instagramEnabled: boolean;
  tiktokEnabled: boolean;
  updatedAt?: number;
}

export interface ProductDraft {
  editingId: string | null;
  name: string;
  priceInput: string;
  description: string;
  category: ProductCategory;
  imageUrl: string;
  imagePath: string;
  visible: boolean;
  inStock: boolean;
}

export interface GalleryUploadDraftItem {
  localId: string;
  file: File;
  previewUrl: string;
  caption: string;
}
