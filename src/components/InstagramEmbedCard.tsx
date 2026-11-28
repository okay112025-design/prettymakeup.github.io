import React, { useEffect } from 'react';
import { ExternalLink, Instagram } from 'lucide-react';
import { getInstagramUrlKind, processInstagramEmbeds } from '../utils/instagram';

interface InstagramEmbedCardProps {
  url: string;
  caption?: string;
}

export const InstagramEmbedCard: React.FC<InstagramEmbedCardProps> = ({
  url,
  caption,
}) => {
  const kind = getInstagramUrlKind(url);
  const permalink = `${url}${url.includes('?') ? '&' : '?'}utm_source=ig_embed&utm_campaign=loading`;

  useEffect(() => {
    processInstagramEmbeds();
  }, [url]);

  return (
    <div className="bg-[#161514] border border-white/15 rounded-[2px] overflow-hidden flex flex-col">
      <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#C9A15B]">
          <Instagram className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {kind === 'reel'
              ? 'Instagram Reel'
              : kind === 'post'
                ? 'Instagram Post'
                : 'Instagram Profile'}
          </span>
        </span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-white/75 hover:text-[#C9A15B] inline-flex items-center gap-1 transition-colors"
        >
          <span>Open</span>
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>

      {/* Official Instagram embed.js container (no Shadow DOM, safe React JSX) */}
      <div className="bg-white p-2 min-h-[340px] max-h-[480px] overflow-y-auto flex items-start justify-center">
        <blockquote
          className="instagram-media"
          data-instgrm-captioned
          data-instgrm-permalink={permalink}
          data-instgrm-version="14"
          style={{
            background: '#FFFFFF',
            border: 0,
            borderRadius: '2px',
            margin: '0 auto',
            maxWidth: '420px',
            minWidth: '260px',
            padding: 0,
            width: '100%',
          }}
        >
          <div className="p-6 text-center text-[#161514] space-y-3">
            <Instagram className="w-7 h-7 mx-auto text-[#8C6724]" aria-hidden="true" />
            <p className="font-serif-display text-lg">
              {caption || 'View on Instagram (@prettymakeup_kigali)'}
            </p>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center min-h-[44px] px-5 bg-[#0B0B0B] text-white text-xs font-bold uppercase tracking-[0.14em] rounded-[2px]"
            >
              View post on Instagram
            </a>
          </div>
        </blockquote>
      </div>
    </div>
  );
};
