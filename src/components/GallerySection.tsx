import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Instagram, Sparkles } from 'lucide-react';
import { BUSINESS_INFO } from '../data/seed';
import { LiveInstagramFeedState } from '../services/social';
import { GalleryItem, InstagramEmbedItem, SiteSettings, SocialFeedItem } from '../types';
import { resolveAssetUrl } from '../utils/assets';
import { InstagramEmbedCard } from './InstagramEmbedCard';
import { InstagramLiveGrid } from './InstagramLiveGrid';

interface GallerySectionProps {
  galleryItems: GalleryItem[];
  instagramEmbeds?: InstagramEmbedItem[];
  liveInstagramFeed: LiveInstagramFeedState;
  socialItems: SocialFeedItem[];
  settings: SiteSettings;
}

interface UnifiedGalleryCard {
  id: string;
  imageUrl: string;
  caption: string;
  timestamp: number;
  source: 'studio' | 'instagram' | 'tiktok';
  link?: string;
}

const TikTokIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

export const GallerySection: React.FC<GallerySectionProps> = ({
  galleryItems,
  instagramEmbeds = [],
  liveInstagramFeed,
  socialItems,
  settings,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const mergedCards = useMemo<UnifiedGalleryCard[]>(() => {
    const studioCards: UnifiedGalleryCard[] = galleryItems.map((item) => ({
      id: `studio-${item.id}`,
      imageUrl: item.imageUrl,
      caption: item.caption || 'Pretty Makeup Kigali studio look',
      timestamp: item.createdAt || 0,
      source: 'studio',
    }));

    const filteredSocial: UnifiedGalleryCard[] = socialItems
      .filter((item) => {
        if (item.source === 'instagram' && !settings.instagramEnabled) return false;
        if (item.source === 'tiktok' && !settings.tiktokEnabled) return false;
        return Boolean(item.imageUrl);
      })
      .map((item) => ({
        id: `social-${item.id}`,
        imageUrl: item.imageUrl,
        caption: item.caption || `@prettymakeup_kigali on ${item.source}`,
        timestamp: item.postedAt || 0,
        source: item.source,
        link: item.link,
      }));

    return [...studioCards, ...filteredSocial].sort((a, b) => b.timestamp - a.timestamp);
  }, [galleryItems, socialItems, settings.instagramEnabled, settings.tiktokEnabled]);

  const scrollByCards = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  return (
    <section id="gallery" className="bg-[#0B0B0B] text-white py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C9A15B]">
              Portfolio
            </p>
            <h2 className="mt-2 font-serif-display font-semibold text-3xl sm:text-4xl text-white [text-wrap:balance]">
              Our <span className="italic font-medium text-[#C9A15B]">Work</span>
            </h2>
            <p className="mt-3 text-base text-[#E7E6E3]/80 max-w-xl">
              Recent bridal glam, editorial makeup, lash artistry, and sculpted nails from our Kigali studio.
            </p>
          </div>

          {mergedCards.length > 0 && (
            <div className="flex items-center gap-3 self-start sm:self-end">
              <button
                type="button"
                onClick={() => scrollByCards(-1)}
                aria-label="Previous gallery photos"
                className="min-w-[48px] min-h-[48px] inline-flex items-center justify-center border border-white/25 text-white hover:border-[#C9A15B] hover:text-[#C9A15B] rounded-[2px] transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollByCards(1)}
                aria-label="Next gallery photos"
                className="min-w-[48px] min-h-[48px] inline-flex items-center justify-center border border-white/25 text-white hover:border-[#C9A15B] hover:text-[#C9A15B] rounded-[2px] transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Horizontal Scroll-Snap Carousel */}
        {mergedCards.length === 0 ? (
          <div className="mt-10 border border-white/15 rounded-[2px] p-10 text-center">
            <p className="text-base text-[#E7E6E3]/80">
              Studio looks are being updated. Follow @prettymakeup_kigali below to view our latest work.
            </p>
          </div>
        ) : (
          <div
            ref={trackRef}
            className="mt-10 flex gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2"
            tabIndex={0}
            aria-label="Gallery carousel"
          >
            {mergedCards.map((card) => {
              const showFallback = !card.imageUrl || failedImages[card.id];

              const cardInner = (
                <figure className="relative w-full h-full flex flex-col bg-[#161514] border border-white/15 rounded-[2px] overflow-hidden group">
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#1A1918]">
                    {showFallback ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                        <Sparkles className="w-6 h-6 text-[#C9A15B]" aria-hidden="true" />
                        <span className="mt-2 text-sm text-[#E7E6E3]">{card.caption}</span>
                      </div>
                    ) : (
                      <img
                        src={resolveAssetUrl(card.imageUrl)}
                        alt={card.caption}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [card.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    )}

                    {/* Source Icon for Social Feed Items */}
                    {card.source !== 'studio' && (
                      <span
                        className="absolute top-3 right-3 w-8 h-8 rounded-[2px] bg-[#0B0B0B]/85 border border-white/20 inline-flex items-center justify-center text-white"
                        title={`From ${card.source === 'instagram' ? 'Instagram' : 'TikTok'}`}
                      >
                        {card.source === 'instagram' ? (
                          <Instagram className="w-4 h-4" />
                        ) : (
                          <TikTokIcon className="w-4 h-4" />
                        )}
                      </span>
                    )}
                  </div>

                  <figcaption className="p-4 text-sm text-[#E7E6E3]/90 leading-snug flex items-center justify-between gap-3">
                    <span className="line-clamp-2">{card.caption}</span>
                    {card.link && (
                      <ExternalLink
                        className="w-4 h-4 shrink-0 text-[#C9A15B]"
                        aria-hidden="true"
                      />
                    )}
                  </figcaption>
                </figure>
              );

              return (
                <div
                  key={card.id}
                  className="snap-start shrink-0 w-[78vw] max-w-[300px] sm:w-[290px] lg:w-[310px]"
                >
                  {card.link ? (
                    <a
                      href={card.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block h-full"
                    >
                      {cardInner}
                    </a>
                  ) : (
                    cardInner
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Live from Instagram: clickable 3x2 grid frame + any staff-embedded posts/Reels */}
        {settings.instagramEnabled && (
          <div className="mt-14 space-y-8">
            <div className="text-center max-w-xl mx-auto">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C9A15B]">
                Live from Instagram
              </p>
              <h3 className="mt-2 font-serif-display font-semibold text-2xl sm:text-3xl text-white">
                Click to Explore <span className="italic font-medium text-[#C9A15B]">@prettymakeup_kigali</span>
              </h3>
            </div>

            <InstagramLiveGrid feedState={liveInstagramFeed} />

            {instagramEmbeds.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                {instagramEmbeds.map((embed) => (
                  <InstagramEmbedCard
                    key={embed.id}
                    url={embed.url}
                    caption={embed.caption}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Two "Follow us" cards */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-5">
          <a
            href={BUSINESS_INFO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[84px] p-6 bg-[#161514] border border-white/15 hover:border-[#C9A15B] rounded-[2px] flex items-center justify-between gap-4 transition-colors group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="w-12 h-12 rounded-[2px] border border-[#C9A15B]/50 inline-flex items-center justify-center text-[#C9A15B] shrink-0">
                <Instagram className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#C9A15B]">
                  Follow us on Instagram
                </p>
                <p className="mt-0.5 text-base sm:text-lg font-bold text-white truncate">
                  {BUSINESS_INFO.socialHandle}
                </p>
              </div>
            </div>
            <ExternalLink
              className="w-5 h-5 text-white/60 group-hover:text-[#C9A15B] shrink-0 transition-colors"
              aria-hidden="true"
            />
          </a>

          <a
            href={BUSINESS_INFO.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[84px] p-6 bg-[#161514] border border-white/15 hover:border-[#C9A15B] rounded-[2px] flex items-center justify-between gap-4 transition-colors group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="w-12 h-12 rounded-[2px] border border-[#C9A15B]/50 inline-flex items-center justify-center text-[#C9A15B] shrink-0">
                <TikTokIcon className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#C9A15B]">
                  Follow us on TikTok
                </p>
                <p className="mt-0.5 text-base sm:text-lg font-bold text-white truncate">
                  {BUSINESS_INFO.socialHandle}
                </p>
              </div>
            </div>
            <ExternalLink
              className="w-5 h-5 text-white/60 group-hover:text-[#C9A15B] shrink-0 transition-colors"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>
    </section>
  );
};
