import React, { useEffect, useState } from 'react';
import { BookingSection } from '../components/BookingSection';
import { Footer } from '../components/Footer';
import { GallerySection } from '../components/GallerySection';
import { HeroSection } from '../components/HeroSection';
import { Navbar } from '../components/Navbar';
import { ServicesMenuSection } from '../components/ServicesMenuSection';
import { ShopSection } from '../components/ShopSection';
import { VisitUsSection } from '../components/VisitUsSection';
import { DEFAULT_SETTINGS } from '../data/seed';
import { SEEDED_SERVICES } from '../data/services';
import { subscribeGallery } from '../services/gallery';
import { subscribeInstagramEmbeds } from '../services/instagramEmbeds';
import { subscribeProducts } from '../services/products';
import { subscribeServices } from '../services/services';
import { subscribeSettings } from '../services/settings';
import {
  LiveInstagramFeedState,
  subscribeLiveInstagramFeed,
  subscribeSocialFeed,
} from '../services/social';
import {
  GalleryItem,
  InstagramEmbedItem,
  Product,
  ServiceCategoryDoc,
  SiteSettings,
  SocialFeedItem,
} from '../types';

export const PublicHomePage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [instagramEmbeds, setInstagramEmbeds] = useState<InstagramEmbedItem[]>([]);
  const [liveInstagramFeed, setLiveInstagramFeed] = useState<LiveInstagramFeedState>({
    configured: false,
    items: [],
    syncedAt: null,
  });
  const [socialItems, setSocialItems] = useState<SocialFeedItem[]>([]);

  const [services, setServices] = useState<ServiceCategoryDoc[]>(SEEDED_SERVICES);
  const [servicesLoading, setServicesLoading] = useState(true);

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [preselectedService, setPreselectedService] = useState('');

  useEffect(() => {
    const unsubProducts = subscribeProducts(
      { includeHidden: false },
      (list) => {
        setProducts(list);
        setProductsLoading(false);
      },
      () => setProductsLoading(false)
    );

    const unsubGallery = subscribeGallery(
      (items) => setGalleryItems(items),
      () => {}
    );

    const unsubServices = subscribeServices(
      (cats) => {
        setServices(cats);
        setServicesLoading(false);
      },
      () => setServicesLoading(false)
    );

    const unsubSettings = subscribeSettings(
      (s) => setSettings(s),
      () => {}
    );

    const unsubSocial = subscribeSocialFeed(
      (items) => setSocialItems(items),
      () => {}
    );

    const unsubIgEmbeds = subscribeInstagramEmbeds((items) =>
      setInstagramEmbeds(items)
    );

    const unsubLiveIg = subscribeLiveInstagramFeed((feed) =>
      setLiveInstagramFeed(feed)
    );

    return () => {
      unsubProducts();
      unsubGallery();
      unsubServices();
      unsubSettings();
      unsubSocial();
      unsubIgEmbeds();
      unsubLiveIg();
    };
  }, []);

  const handleBookService = (serviceLabel: string) => {
    setPreselectedService(serviceLabel);
    const bookEl = document.getElementById('book');
    if (bookEl) {
      bookEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#161514]">
      <Navbar bannerText={settings.banner} />
      <main className="flex-1">
        <HeroSection settings={settings} />
        <ServicesMenuSection
          categories={services}
          loading={servicesLoading}
          onBookService={handleBookService}
        />
        <ShopSection
          products={products}
          whatsappNumber={settings.whatsapp}
          loading={productsLoading}
        />
        <GallerySection
          galleryItems={galleryItems}
          instagramEmbeds={instagramEmbeds}
          liveInstagramFeed={liveInstagramFeed}
          socialItems={socialItems}
          settings={settings}
        />
        <BookingSection
          categories={services}
          settings={settings}
          preselectedService={preselectedService}
        />
        <VisitUsSection settings={settings} />
      </main>
      <Footer settings={settings} />
    </div>
  );
};
