import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Images,
  ListChecks,
  LogOut,
  Package,
  Settings,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { GalleryAdminTab } from '../components/admin/GalleryAdminTab';
import { ProductsAdminTab } from '../components/admin/ProductsAdminTab';
import { ServicesAdminTab } from '../components/admin/ServicesAdminTab';
import { SettingsAdminTab } from '../components/admin/SettingsAdminTab';
import { DEFAULT_SETTINGS } from '../data/seed';
import { SEEDED_SERVICES } from '../data/services';
import {
  AuthStatusResponse,
  StaffSession,
  fetchAuthStatus,
  loginStaff,
  logoutStaff,
  setupFirstStaffAccount,
} from '../services/auth';
import {
  createGalleryItem,
  deleteGalleryItem,
  reorderGalleryItems,
  subscribeGallery,
  updateGalleryCaption,
} from '../services/gallery';
import {
  addInstagramEmbed,
  deleteInstagramEmbed,
  reorderInstagramEmbeds,
  subscribeInstagramEmbeds,
} from '../services/instagramEmbeds';
import {
  createProduct,
  deleteProduct,
  reorderProducts,
  subscribeProducts,
  updateProduct,
} from '../services/products';
import { saveAllServiceCategories, subscribeServices } from '../services/services';
import { saveSettings, subscribeSettings } from '../services/settings';
import { triggerSocialFeedRefresh } from '../services/social';
import { uploadImageAsset } from '../services/storage';
import {
  GalleryItem,
  GalleryUploadDraftItem,
  InstagramEmbedItem,
  Product,
  ProductDraft,
  ServiceCategoryDoc,
  SiteSettings,
} from '../types';
import { formatLiveNumberInput, parseNumberInput } from '../utils/format';

interface AdminPageProps {
  session: StaffSession | null;
  onSessionChange: (session: StaffSession | null) => void;
  onNavigateHome: () => void;
}

type AdminTab = 'products' | 'gallery' | 'services' | 'settings';

const EMPTY_PRODUCT_DRAFT: ProductDraft = {
  editingId: null,
  name: '',
  priceInput: '',
  description: '',
  category: 'Makeup',
  imageUrl: '',
  imagePath: '',
  visible: true,
  inStock: true,
};

export const AdminPage: React.FC<AdminPageProps> = ({
  session,
  onSessionChange,
  onNavigateHome,
}) => {
  // Server auth state
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [serverUnavailable, setServerUnavailable] = useState(false);

  // Login / First-run setup form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Navigation & feedback state
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live collections
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(true);

  // Preserved drafts across tab switches
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [productDraft, setProductDraft] = useState<ProductDraft>(EMPTY_PRODUCT_DRAFT);
  const [productUploadProgress, setProductUploadProgress] = useState<number | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);

  const [galleryQueue, setGalleryQueue] = useState<GalleryUploadDraftItem[]>([]);
  const [galleryUploadProgress, setGalleryUploadProgress] = useState<number | null>(null);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [galleryCaptionDrafts, setGalleryCaptionDrafts] = useState<Record<string, string>>({});

  const [instagramEmbeds, setInstagramEmbeds] = useState<InstagramEmbedItem[]>([]);
  const [igUrlDraft, setIgUrlDraft] = useState('');
  const [igCaptionDraft, setIgCaptionDraft] = useState('');
  const [addingIgEmbed, setAddingIgEmbed] = useState(false);

  const [servicesDraft, setServicesDraft] = useState<ServiceCategoryDoc[]>(SEEDED_SERVICES);
  const [servicesDirty, setServicesDirty] = useState(false);
  const [savingServices, setSavingServices] = useState(false);

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [heroProgress, setHeroProgress] = useState<number | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [syncingSocial, setSyncingSocial] = useState(false);
  const [socialSyncMessage, setSocialSyncMessage] = useState<string | null>(null);

  // In-app delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<
    | { type: 'product'; item: Product }
    | { type: 'gallery'; item: GalleryItem }
    | { type: 'instagramEmbed'; item: InstagramEmbedItem }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const isAuthenticated = Boolean(session?.token);

  const showToast = (msg: string) => {
    setErrorMessage(null);
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Check server auth configuration & active session status
  useEffect(() => {
    let active = true;
    fetchAuthStatus()
      .then((status) => {
        if (!active) return;
        setAuthStatus(status);
        if (status.configuredEmailHint && !email) {
          setEmail(status.configuredEmailHint);
        }
        setAuthLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setServerUnavailable(true);
        setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to server data once staff is signed in
  useEffect(() => {
    if (!isAuthenticated) return;

    const unsubProducts = subscribeProducts(
      { includeHidden: true },
      (list) => {
        setProducts(list);
        setProductsLoading(false);
      },
      (err) => {
        setProductsLoading(false);
        setErrorMessage(err.message || 'Could not load products.');
      }
    );

    const unsubGallery = subscribeGallery(
      (items) => {
        setGalleryItems(items);
        setGalleryLoading(false);
      },
      (err) => {
        setGalleryLoading(false);
        setErrorMessage(err.message || 'Could not load gallery.');
      }
    );

    const unsubServices = subscribeServices((cats) => {
      setServicesDraft((prev) => (servicesDirty ? prev : cats));
    });

    const unsubSettings = subscribeSettings((s) => {
      setSettingsDraft((prev) => (settingsDirty ? prev : s));
    });

    const unsubIgEmbeds = subscribeInstagramEmbeds((items) =>
      setInstagramEmbeds(items)
    );

    return () => {
      unsubProducts();
      unsubGallery();
      unsubServices();
      unsubSettings();
      unsubIgEmbeds();
    };
  }, [isAuthenticated, servicesDirty, settingsDirty]);

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (password.length < 8) {
      setLoginError('Please choose a password with at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setLoginError('Passwords do not match.');
      return;
    }

    setLoginBusy(true);
    try {
      const nextSession = await setupFirstStaffAccount(email.trim(), password);
      onSessionChange(nextSession);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'Could not create staff account.'
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginBusy(true);
    try {
      const nextSession = await loginStaff(email.trim(), password);
      onSessionChange(nextSession);
      setPassword('');
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'Incorrect email or password.'
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const handleSignOut = () => {
    logoutStaff();
    onSessionChange(null);
    setPassword('');
  };

  // --- Products handlers ---
  const handlePickProductPhoto = async (file: File) => {
    setErrorMessage(null);
    try {
      setProductUploadProgress(10);
      const uploaded = await uploadImageAsset(file, 'products', (pct) =>
        setProductUploadProgress(pct)
      );
      setProductDraft((prev) => ({
        ...prev,
        imageUrl: uploaded.url,
        imagePath: uploaded.path,
      }));
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not upload photo.'
      );
    } finally {
      setProductUploadProgress(null);
    }
  };

  const handleSaveProduct = async () => {
    setErrorMessage(null);
    if (!productDraft.imageUrl) {
      setErrorMessage('Please add a product photo in Step 1.');
      return;
    }
    if (!productDraft.name.trim()) {
      setErrorMessage('Please type a product name in Step 2.');
      return;
    }
    const numericPrice = parseNumberInput(productDraft.priceInput);
    if (productDraft.priceInput.trim() === '') {
      setErrorMessage('Please enter a price in RWF (or 0 for "Ask for price") in Step 3.');
      return;
    }

    setSavingProduct(true);
    try {
      if (productDraft.editingId) {
        await updateProduct(productDraft.editingId, {
          name: productDraft.name.trim(),
          price: numericPrice,
          description: productDraft.description.trim(),
          category: productDraft.category,
          imageUrl: productDraft.imageUrl,
          imagePath: productDraft.imagePath,
          visible: productDraft.visible,
          inStock: productDraft.inStock,
          isSample: false,
        });
      } else {
        await createProduct({
          name: productDraft.name.trim(),
          price: numericPrice,
          description: productDraft.description.trim(),
          category: productDraft.category,
          imageUrl: productDraft.imageUrl,
          imagePath: productDraft.imagePath,
          visible: productDraft.visible,
          inStock: productDraft.inStock,
          order: products.length,
          isSample: false,
        });
      }

      setProductDraft(EMPTY_PRODUCT_DRAFT);
      setProductFormOpen(false);
      showToast("Saved! It's now on your website.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not save product.'
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const handleEditProduct = (product: Product) => {
    setProductDraft({
      editingId: product.id,
      name: product.name,
      priceInput:
        product.price > 0 ? formatLiveNumberInput(String(product.price)) : '0',
      description: product.description,
      category: product.category,
      imageUrl: product.imageUrl,
      imagePath: product.imagePath,
      visible: product.visible,
      inStock: product.inStock,
    });
    setProductFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleProductVisibility = async (product: Product) => {
    setErrorMessage(null);
    try {
      await updateProduct(product.id, { visible: !product.visible });
      showToast(
        !product.visible
          ? 'Product is now shown on your website.'
          : 'Product hidden from website.'
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not update product.'
      );
    }
  };

  const handleReorderProducts = async (ordered: Product[]) => {
    setProducts(ordered);
    try {
      await reorderProducts(ordered);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not save new order.'
      );
    }
  };

  // --- Gallery handlers ---
  const handleAddGalleryFiles = (fileList: FileList) => {
    setErrorMessage(null);
    const additions: GalleryUploadDraftItem[] = [];
    Array.from(fileList).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      additions.push({
        localId: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        caption: '',
      });
    });
    if (additions.length === 0) {
      setErrorMessage('Please select image files (JPG, PNG, or WebP).');
      return;
    }
    setGalleryQueue((prev) => [...prev, ...additions]);
  };

  const handleUploadGalleryQueue = async () => {
    if (galleryQueue.length === 0) return;
    setErrorMessage(null);
    setUploadingGallery(true);
    try {
      const total = galleryQueue.length;
      for (let i = 0; i < total; i += 1) {
        const queued = galleryQueue[i];
        const uploaded = await uploadImageAsset(queued.file, 'gallery', (pct) => {
          const overall = Math.round(((i + pct / 100) / total) * 100);
          setGalleryUploadProgress(overall);
        });
        await createGalleryItem({
          imageUrl: uploaded.url,
          imagePath: uploaded.path,
          caption: queued.caption.trim(),
          order: 0,
        });
        URL.revokeObjectURL(queued.previewUrl);
      }
      setGalleryQueue([]);
      showToast("Saved! It's now on your website.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not upload gallery photos.'
      );
    } finally {
      setGalleryUploadProgress(null);
      setUploadingGallery(false);
    }
  };

  const handleSaveGalleryCaption = async (item: GalleryItem) => {
    const caption = (galleryCaptionDrafts[item.id] ?? item.caption).trim();
    try {
      await updateGalleryCaption(item.id, caption);
      setGalleryCaptionDrafts((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      showToast('Caption updated!');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not update caption.'
      );
    }
  };

  const handleReorderGallery = async (ordered: GalleryItem[]) => {
    setGalleryItems(ordered);
    try {
      await reorderGalleryItems(ordered);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not save gallery order.'
      );
    }
  };

  const handleAddInstagramEmbed = async () => {
    setErrorMessage(null);
    setAddingIgEmbed(true);
    try {
      await addInstagramEmbed(igUrlDraft, igCaptionDraft);
      setIgUrlDraft('');
      setIgCaptionDraft('');
      showToast("Saved! It's now on your website.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not add Instagram link.'
      );
    } finally {
      setAddingIgEmbed(false);
    }
  };

  const handleReorderInstagramEmbeds = async (ordered: InstagramEmbedItem[]) => {
    setInstagramEmbeds(ordered);
    try {
      await reorderInstagramEmbeds(ordered);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not save Instagram order.'
      );
    }
  };

  // --- Services handlers ---
  const handleSaveServices = async () => {
    setErrorMessage(null);
    setSavingServices(true);
    try {
      await saveAllServiceCategories(servicesDraft);
      setServicesDirty(false);
      showToast("Saved! It's now on your website.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not save services.'
      );
    } finally {
      setSavingServices(false);
    }
  };

  // --- Settings handlers ---
  const handlePickHeroPhoto = async (file: File) => {
    setErrorMessage(null);
    try {
      setHeroProgress(10);
      const uploaded = await uploadImageAsset(file, 'hero', (pct) =>
        setHeroProgress(pct)
      );
      setSettingsDraft((prev) => ({
        ...prev,
        heroImageUrl: uploaded.url,
        heroImagePath: uploaded.path,
      }));
      setSettingsDirty(true);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not upload hero photo.'
      );
    } finally {
      setHeroProgress(null);
    }
  };

  const handleSaveSettings = async () => {
    setErrorMessage(null);
    setSavingSettings(true);
    try {
      const cleanedPhones = settingsDraft.phones
        .map((p) => p.trim())
        .filter(Boolean);
      await saveSettings({
        ...settingsDraft,
        phones: cleanedPhones.length > 0 ? cleanedPhones : DEFAULT_SETTINGS.phones,
      });
      setSettingsDirty(false);
      showToast("Saved! It's now on your website.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not save settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRefreshSocialNow = async () => {
    setSyncingSocial(true);
    setSocialSyncMessage(null);
    try {
      const result = await triggerSocialFeedRefresh();
      setSocialSyncMessage(result.message);
    } catch (err) {
      setSocialSyncMessage(
        err instanceof Error
          ? err.message
          : 'Could not refresh Instagram feed right now.'
      );
    } finally {
      setSyncingSocial(false);
    }
  };

  // --- Confirm Delete ---
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMessage(null);
    try {
      if (deleteTarget.type === 'product') {
        await deleteProduct(deleteTarget.item);
        if (productDraft.editingId === deleteTarget.item.id) {
          setProductDraft(EMPTY_PRODUCT_DRAFT);
          setProductFormOpen(false);
        }
      } else if (deleteTarget.type === 'gallery') {
        await deleteGalleryItem(deleteTarget.item);
      } else {
        await deleteInstagramEmbed(deleteTarget.item.id);
      }
      setDeleteTarget(null);
      showToast('Deleted from your website.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not delete item.'
      );
    } finally {
      setDeleting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#EFEEEC] flex items-center justify-center p-4">
        <div className="bg-white border border-[#D9D5CF] rounded-[2px] p-8 w-full max-w-md text-center">
          <p className="font-serif-display text-xl text-[#161514]">Loading staff portal...</p>
        </div>
      </div>
    );
  }

  // Static host guard (e.g. GitHub Pages)
  if (!isAuthenticated && serverUnavailable) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex flex-col justify-between p-4 sm:p-8">
        <div className="max-w-md w-full mx-auto pt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onNavigateHome}
            className="min-h-[44px] inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-white/80 hover:text-[#C9A15B]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to website</span>
          </button>
        </div>

        <div className="max-w-md w-full mx-auto my-10 bg-white border border-[#D9D5CF] border-t-4 border-t-[#C9A15B] rounded-[2px] p-6 sm:p-8 text-center space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8C6724]">
            Pretty Makeup Kigali
          </p>
          <h1 className="font-serif-display text-2xl text-[#161514]">
            Static Preview Mode
          </h1>
          <p className="text-sm text-[#5D5A56] leading-relaxed">
            The public website is running on static hosting. Staff editing requires running the Node server backend.
          </p>
          <button
            type="button"
            onClick={onNavigateHome}
            className="w-full min-h-[48px] px-6 bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B] text-xs font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors"
          >
            Return to Public Website
          </button>
        </div>

        <p className="text-center text-xs text-white/50 pb-4">
          Pretty Makeup Kigali
        </p>
      </div>
    );
  }

  // First-run setup OR Staff login screen
  if (!isAuthenticated) {
    const needsSetup = Boolean(authStatus?.needsSetup);

    return (
      <div className="min-h-screen bg-[#0B0B0B] flex flex-col justify-between p-4 sm:p-8">
        <div className="max-w-md w-full mx-auto pt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onNavigateHome}
            className="min-h-[44px] inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-white/80 hover:text-[#C9A15B]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to website</span>
          </button>
        </div>

        <div className="max-w-md w-full mx-auto my-10 bg-white border border-[#D9D5CF] border-t-4 border-t-[#C9A15B] rounded-[2px] p-6 sm:p-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8C6724]">
              Pretty Makeup Kigali
            </p>
            <h1 className="mt-2 font-serif-display text-3xl text-[#161514]">
              {needsSetup ? 'Create Staff Account' : 'Staff Login'}
            </h1>
            <p className="mt-2 text-sm text-[#5D5A56]">
              {needsSetup
                ? 'Set up your salon staff email and password once. After saving, only your account can edit products, photos, and prices.'
                : 'Sign in with your staff email and password to update products, photos, and prices.'}
            </p>
          </div>

          {loginError && (
            <div
              role="alert"
              className="mt-5 p-3.5 bg-[#9E2A2B]/10 border border-[#9E2A2B] text-[#9E2A2B] text-sm font-bold rounded-[2px]"
            >
              {loginError}
            </div>
          )}

          <form
            onSubmit={needsSetup ? handleSetupSubmit : handleLoginSubmit}
            className="mt-6 space-y-5"
          >
            <div>
              <label
                htmlFor="staff-email"
                className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
              >
                Staff Email
              </label>
              <input
                id="staff-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@prettymakeup.rw"
                className="w-full min-h-[52px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] bg-white focus:border-[#C9A15B]"
              />
            </div>

            <div>
              <label
                htmlFor="staff-password"
                className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
              >
                {needsSetup ? 'Choose Password (min 8 characters)' : 'Password'}
              </label>
              <input
                id="staff-password"
                type="password"
                required
                minLength={needsSetup ? 8 : undefined}
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={needsSetup ? 'Create a strong password' : 'Enter your password'}
                className="w-full min-h-[52px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] bg-white focus:border-[#C9A15B]"
              />
            </div>

            {needsSetup && (
              <div>
                <label
                  htmlFor="staff-confirm-password"
                  className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
                >
                  Confirm Password
                </label>
                <input
                  id="staff-confirm-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full min-h-[52px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] bg-white focus:border-[#C9A15B]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full min-h-[54px] px-6 bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B] text-sm font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors disabled:opacity-60"
            >
              {loginBusy
                ? 'Please wait...'
                : needsSetup
                  ? 'Create Staff Account & Sign In'
                  : 'Sign in'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-white/50 pb-4">
          Staff access only · Pretty Makeup Kigali
        </p>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'products', label: 'Products', icon: <Package className="w-5 h-5" /> },
    { id: 'gallery', label: 'Gallery', icon: <Images className="w-5 h-5" /> },
    { id: 'services', label: 'Services', icon: <ListChecks className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#EFEEEC] text-[#161514] pb-24 md:pb-12">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 bg-[#0B0B0B] text-white border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo compact />
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-white/85 hover:text-[#C9A15B] whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">View website</span>
              <span className="sm:hidden">Site</span>
            </a>

            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[44px] px-3 border border-white/20 hover:border-[#C9A15B] rounded-[2px] inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-white whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>

        {/* Desktop Tab Bar */}
        <nav
          aria-label="Admin sections"
          className="hidden md:block bg-[#161514] border-t border-white/10"
        >
          <div className="max-w-5xl mx-auto px-6 flex items-center gap-2">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[50px] px-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] border-b-2 transition-colors ${
                    active
                      ? 'border-[#C9A15B] text-[#C9A15B]'
                      : 'border-transparent text-white/75 hover:text-white'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
        {toastMessage && (
          <div
            role="status"
            className="mb-6 p-4 bg-[#1FA855] text-white rounded-[2px] flex items-center gap-3 shadow-sm"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="text-sm sm:text-base font-bold">{toastMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 p-4 bg-white border-2 border-[#9E2A2B] text-[#9E2A2B] rounded-[2px] text-sm sm:text-base font-bold"
          >
            {errorMessage}
          </div>
        )}

        {activeTab === 'products' && (
          <ProductsAdminTab
            products={products}
            loading={productsLoading}
            draft={productDraft}
            onDraftChange={setProductDraft}
            formOpen={productFormOpen}
            onFormOpenChange={setProductFormOpen}
            uploadProgress={productUploadProgress}
            saving={savingProduct}
            onPickPhoto={handlePickProductPhoto}
            onSaveProduct={handleSaveProduct}
            onCancelEdit={() => {
              setProductDraft(EMPTY_PRODUCT_DRAFT);
              setProductFormOpen(false);
            }}
            onEditProduct={handleEditProduct}
            onToggleVisibility={handleToggleProductVisibility}
            onRequestDelete={(item) => setDeleteTarget({ type: 'product', item })}
            onReorder={handleReorderProducts}
          />
        )}

        {activeTab === 'gallery' && (
          <GalleryAdminTab
            items={galleryItems}
            loading={galleryLoading}
            uploadQueue={galleryQueue}
            uploading={uploadingGallery}
            uploadProgress={galleryUploadProgress}
            captionDrafts={galleryCaptionDrafts}
            onAddFilesToQueue={handleAddGalleryFiles}
            onUpdateQueueCaption={(localId, caption) =>
              setGalleryQueue((prev) =>
                prev.map((q) => (q.localId === localId ? { ...q, caption } : q))
              )
            }
            onRemoveFromQueue={(localId) =>
              setGalleryQueue((prev) => {
                const found = prev.find((q) => q.localId === localId);
                if (found) URL.revokeObjectURL(found.previewUrl);
                return prev.filter((q) => q.localId !== localId);
              })
            }
            onUploadQueue={handleUploadGalleryQueue}
            onCaptionDraftChange={(id, caption) =>
              setGalleryCaptionDrafts((prev) => ({ ...prev, [id]: caption }))
            }
            onSaveCaption={handleSaveGalleryCaption}
            onReorder={handleReorderGallery}
            onRequestDelete={(item) => setDeleteTarget({ type: 'gallery', item })}
            instagramEmbeds={instagramEmbeds}
            igUrlDraft={igUrlDraft}
            igCaptionDraft={igCaptionDraft}
            addingIgEmbed={addingIgEmbed}
            onIgUrlDraftChange={setIgUrlDraft}
            onIgCaptionDraftChange={setIgCaptionDraft}
            onAddInstagramEmbed={handleAddInstagramEmbed}
            onReorderInstagramEmbeds={handleReorderInstagramEmbeds}
            onRequestDeleteInstagramEmbed={(item) =>
              setDeleteTarget({ type: 'instagramEmbed', item })
            }
          />
        )}

        {activeTab === 'services' && (
          <ServicesAdminTab
            categories={servicesDraft}
            hasUnsavedChanges={servicesDirty}
            saving={savingServices}
            onChangeCategories={(next) => {
              setServicesDraft(next);
              setServicesDirty(true);
            }}
            onSaveAll={handleSaveServices}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsAdminTab
            draft={settingsDraft}
            onDraftChange={(updater) => {
              setSettingsDraft(updater);
              setSettingsDirty(true);
            }}
            heroProgress={heroProgress}
            saving={savingSettings}
            syncingSocial={syncingSocial}
            socialSyncMessage={socialSyncMessage}
            onPickHeroPhoto={handlePickHeroPhoto}
            onClearHeroPhoto={() => {
              setSettingsDraft((prev) => ({
                ...prev,
                heroImageUrl: '',
                heroImagePath: '',
              }));
              setSettingsDirty(true);
            }}
            onSaveSettings={handleSaveSettings}
            onRefreshSocialNow={handleRefreshSocialNow}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile admin navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0B0B0B] border-t border-white/15 grid grid-cols-4"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[64px] flex flex-col items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                active ? 'text-[#C9A15B]' : 'text-white/75'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* In-App Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === 'product'
            ? 'Delete this product?'
            : deleteTarget?.type === 'gallery'
              ? 'Delete this gallery photo?'
              : 'Remove this Instagram embed?'
        }
        message={
          deleteTarget?.type === 'product'
            ? `Are you sure you want to remove "${deleteTarget.item.name}" from your shop? This cannot be undone.`
            : deleteTarget?.type === 'gallery'
              ? 'Are you sure you want to remove this photo from your gallery? This cannot be undone.'
              : 'Are you sure you want to remove this Instagram embed from your website?'
        }
        confirmLabel="Yes, delete"
        cancelLabel="Keep it"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
};
