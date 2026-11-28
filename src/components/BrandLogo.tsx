import React from 'react';
import { BUSINESS_INFO } from '../data/seed';

interface BrandLogoProps {
  compact?: boolean;
  align?: 'left' | 'center';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, align = 'left' }) => {
  return (
    <span
      className={`inline-flex flex-col leading-none select-none ${
        align === 'center' ? 'items-center text-center' : 'items-start text-left'
      }`}
    >
      <span
        className={`font-sans-body font-black uppercase text-white whitespace-nowrap ${
          compact
            ? 'text-sm sm:text-base tracking-[0.22em]'
            : 'text-base sm:text-lg tracking-[0.24em]'
        }`}
      >
        {BUSINESS_INFO.shortLogo}
      </span>
      <span
        className={`font-script text-[#C9A15B] whitespace-nowrap ${
          compact ? 'text-base sm:text-lg mt-0.5' : 'text-lg sm:text-xl mt-0.5'
        }`}
      >
        {BUSINESS_INFO.tagline}
      </span>
    </span>
  );
};
