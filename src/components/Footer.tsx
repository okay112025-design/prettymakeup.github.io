import React from 'react';
import { Instagram } from 'lucide-react';
import { BUSINESS_INFO } from '../data/seed';
import { SiteSettings } from '../types';
import { buildTelHref } from '../utils/whatsapp';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  settings: SiteSettings;
}

const TikTokIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

export const Footer: React.FC<FooterProps> = ({ settings }) => {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0B0B0B] text-white border-t border-white/10 py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 items-start">
          {/* Brand */}
          <div>
            <BrandLogo />
            <p className="mt-4 font-serif-display italic text-base text-[#E7E6E3]/80">
              {BUSINESS_INFO.footerLine}
            </p>
            <p className="mt-2 text-sm text-[#E7E6E3]/65">{BUSINESS_INFO.address}</p>
          </div>

          {/* Phones */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#C9A15B]">
              Contact
            </h3>
            <ul className="mt-3 space-y-2">
              {settings.phones.map((phone) => (
                <li key={phone}>
                  <a
                    href={buildTelHref(phone)}
                    className="text-sm text-white/85 hover:text-[#C9A15B] transition-colors"
                  >
                    {phone}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-white/65">{settings.hours}</p>
          </div>

          {/* Socials */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#C9A15B]">
              Follow Us
            </h3>
            <div className="mt-3 flex items-center gap-3">
              <a
                href={BUSINESS_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Pretty Makeup Kigali on Instagram"
                className="min-w-[44px] min-h-[44px] border border-white/20 hover:border-[#C9A15B] text-white hover:text-[#C9A15B] rounded-[2px] inline-flex items-center justify-center transition-colors"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href={BUSINESS_INFO.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Pretty Makeup Kigali on TikTok"
                className="min-w-[44px] min-h-[44px] border border-white/20 hover:border-[#C9A15B] text-white hover:text-[#C9A15B] rounded-[2px] inline-flex items-center justify-center transition-colors"
              >
                <TikTokIcon className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <p>
            © {year} {BUSINESS_INFO.name}. All rights reserved.
          </p>
          <p>{BUSINESS_INFO.address}</p>
        </div>
      </div>
    </footer>
  );
};
