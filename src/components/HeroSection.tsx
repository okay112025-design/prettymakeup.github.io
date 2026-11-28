import React, { useState } from 'react';
import { BUSINESS_INFO } from '../data/seed';
import { SiteSettings } from '../types';
import { resolveAssetUrl } from '../utils/assets';
import { HeroIllustration } from './HeroIllustration';

interface HeroSectionProps {
  settings: SiteSettings;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ settings }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const hasUploadedHero = Boolean(settings.heroImageUrl && !imgFailed);
  const primaryPhone = settings.phones[0] || BUSINESS_INFO.primaryPhoneDisplay;
  const displayPhoneShort = primaryPhone.replace('+250 ', '0');

  return (
    <section
      id="home"
      className="hero-gradient text-white relative overflow-hidden pt-12 pb-24 sm:pt-16 sm:pb-28 lg:pt-20 lg:pb-36"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 text-center lg:text-left">
            <p className="font-script text-[#C9A15B] text-3xl sm:text-4xl lg:text-[42px] leading-tight">
              {BUSINESS_INFO.tagline}
            </p>

            <h1 className="mt-3 font-serif-display font-semibold text-4xl sm:text-5xl lg:text-[64px] leading-[1.08] tracking-tight text-white [text-wrap:balance]">
              {BUSINESS_INFO.heroPrefix}{' '}
              <span className="italic font-medium text-[#C9A15B]">{BUSINESS_INFO.heroAccent}</span>
            </h1>

            <p className="mt-5 text-base sm:text-lg lg:text-xl text-[#E7E6E3] max-w-xl mx-auto lg:mx-0 leading-relaxed">
              {BUSINESS_INFO.subHeadline}
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-4">
              <a
                href="#book"
                className="min-h-[48px] px-8 inline-flex items-center justify-center bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B] text-xs sm:text-sm font-bold uppercase tracking-[0.16em] rounded-[2px] transition-colors whitespace-nowrap"
              >
                BOOK NOW
              </a>
              <a
                href="#shop"
                className="min-h-[48px] px-8 inline-flex items-center justify-center border border-white text-white hover:bg-white hover:text-[#0B0B0B] text-xs sm:text-sm font-bold uppercase tracking-[0.16em] rounded-[2px] transition-colors whitespace-nowrap"
              >
                SHOP PRODUCTS
              </a>
            </div>

            <p className="mt-8 text-xs sm:text-sm text-[#E7E6E3]/90 tracking-wide">
              <span>{settings.hours ? `Open ${settings.hours}` : BUSINESS_INFO.shortHours}</span>
              <span aria-hidden="true" className="mx-2 text-[#C9A15B]">
                ·
              </span>
              <span>{BUSINESS_INFO.shortAddress}</span>
              <span aria-hidden="true" className="mx-2 text-[#C9A15B]">
                ·
              </span>
              <a
                href={`tel:${primaryPhone.replace(/[^+\d]/g, '')}`}
                className="underline decoration-[#C9A15B]/60 underline-offset-4 hover:text-[#C9A15B] transition-colors"
              >
                {displayPhoneShort}
              </a>
            </p>
          </div>

          {/* Right Visual Column */}
          <div className="lg:col-span-5 flex items-center justify-center">
            {hasUploadedHero ? (
              <div className="w-full max-w-[440px] aspect-[4/5] rounded-[2px] overflow-hidden border border-[#C9A15B]/50 shadow-2xl bg-[#161514]">
                <img
                  src={resolveAssetUrl(settings.heroImageUrl)}
                  alt="Pretty Makeup Kigali beauty studio"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <HeroIllustration />
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
