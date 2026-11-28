import React, { useState } from 'react';
import { ExternalLink, Instagram, Layers, Play } from 'lucide-react';
import { BUSINESS_INFO } from '../data/seed';
import { LiveInstagramFeedState } from '../services/social';
import { resolveAssetUrl } from '../utils/assets';

interface InstagramLiveGridProps {
  feedState: LiveInstagramFeedState;
}

export const InstagramLiveGrid: React.FC<InstagramLiveGridProps> = ({ feedState }) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const posts = feedState.items.slice(0, 6);

  return (
    <div className="bg-[#161514] border border-[#C9A15B]/45 rounded-[2px] overflow-hidden max-w-2xl mx-auto shadow-2xl">
      {/* Frame Header */}
      <div className="px-4 sm:px-6 py-4 bg-[#161514] border-b border-[#C9A15B]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-[2px] bg-[#0B0B0B] border border-[#C9A15B]/60 inline-flex items-center justify-center text-[#C9A15B] shrink-0">
            <Instagram className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-bold text-white truncate">
              {BUSINESS_INFO.socialHandle}
            </p>
            <p className="text-xs text-[#E7E6E3]/80">
              {posts.length > 0
                ? 'Latest Instagram posts & Reels — tap any tile to view'
                : 'Tap the feed below to view our latest Reels & looks on Instagram'}
            </p>
          </div>
        </div>

        <a
          href={BUSINESS_INFO.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-5 bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B] text-xs font-bold uppercase tracking-[0.14em] rounded-[2px] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Open Instagram</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Live 3x2 Instagram Grid fetched via Instagram Graph API */}
      {posts.length > 0 ? (
        <div className="bg-[#0B0B0B] p-1.5 sm:p-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2">
          {posts.map((post) => {
            const showFallback = !post.imageUrl || failedImages[post.id];
            return (
              <a
                key={post.id}
                href={post.permalink}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={
                  post.caption
                    ? `${post.caption} — View on Instagram`
                    : 'View post on Instagram'
                }
                className="group relative aspect-[4/5] bg-[#161514] border border-[#C9A15B]/20 overflow-hidden block focus-visible:z-10"
              >
                {showFallback ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-white">
                    <Instagram className="w-6 h-6 text-[#C9A15B]" aria-hidden="true" />
                    <span className="mt-2 text-xs text-[#E7E6E3]/80 line-clamp-3">
                      {post.caption || 'View post on Instagram'}
                    </span>
                  </div>
                ) : (
                  <img
                    src={resolveAssetUrl(post.imageUrl)}
                    alt={post.caption || 'Pretty Makeup Kigali Instagram post'}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [post.id]: true }))
                    }
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                )}

                {/* Media type badge (Reel / Carousel) matching Instagram profile grid */}
                {post.mediaType === 'VIDEO' && (
                  <span
                    className="absolute top-2.5 right-2.5 w-7 h-7 rounded-[2px] bg-[#0B0B0B]/75 border border-[#C9A15B]/40 text-white inline-flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                  </span>
                )}
                {post.mediaType === 'CAROUSEL_ALBUM' && (
                  <span
                    className="absolute top-2.5 right-2.5 w-7 h-7 rounded-[2px] bg-[#0B0B0B]/75 border border-[#C9A15B]/40 text-white inline-flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </span>
                )}

                {/* Hover Caption & Click Prompt */}
                <div className="absolute inset-0 bg-[#0B0B0B]/70 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity p-3 flex flex-col justify-between text-white">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C9A15B] inline-flex items-center gap-1">
                    <span>Click to view</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </span>
                  {post.caption && (
                    <p className="text-xs leading-snug line-clamp-3 text-white/95">
                      {post.caption}
                    </p>
                  )}
                </div>
              </a>
            );
          })}
        </div>
      ) : (
        /* Framed 3x3 @prettymakeup_kigali grid preview while IG_ACCESS_TOKEN is pending */
        <div className="p-2.5 sm:p-4 bg-[#0B0B0B]">
          <a
            href={BUSINESS_INFO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open @prettymakeup_kigali Instagram feed to view recent posts and Reels"
            className="group relative block w-full overflow-hidden border border-[#C9A15B]/35 rounded-[2px] bg-[#161514]"
          >
            <img
              src={resolveAssetUrl('/assets/aistudio/image_12c5b086.png')}
              alt="Recent makeup, nail artistry, and bridal beauty posts from @prettymakeup_kigali on Instagram"
              loading="lazy"
              className="w-full h-auto block select-none transition-transform duration-500 group-hover:scale-[1.015]"
            />

            {/* Subtle dark gradient & hover CTA in brand black & gold */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/75 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />

            <div className="pointer-events-none absolute inset-x-0 bottom-3 sm:bottom-5 flex justify-center px-4">
              <span className="min-h-[44px] px-5 bg-[#0B0B0B]/90 group-hover:bg-[#C9A15B] border border-[#C9A15B] text-[#C9A15B] group-hover:text-[#0B0B0B] text-xs font-bold uppercase tracking-[0.14em] rounded-[2px] inline-flex items-center gap-2 transition-colors shadow-lg">
                <Instagram className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Click to View on Instagram</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </span>
            </div>
          </a>
        </div>
      )}

      {/* Footer Link */}
      <a
        href={BUSINESS_INFO.instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="px-4 sm:px-6 py-3.5 bg-[#161514] border-t border-[#C9A15B]/25 flex items-center justify-between gap-3 text-xs sm:text-sm text-[#E7E6E3]/90 hover:text-[#C9A15B] transition-colors"
      >
        <span>See all Reels, bridal transformations &amp; stories on Instagram</span>
        <ExternalLink className="w-4 h-4 text-[#C9A15B] shrink-0" aria-hidden="true" />
      </a>
    </div>
  );
};
