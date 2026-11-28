import React from 'react';

export const HeroIllustration: React.FC = () => {
  return (
    <div
      className="relative w-full max-w-[380px] lg:max-w-[440px] mx-auto flex items-center justify-center"
      aria-label="Luxury gold and black makeup compact mirror, lipstick, and brush illustration"
    >
      <svg
        viewBox="0 0 420 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto drop-shadow-[0_24px_48px_rgba(0,0,0,0.45)]"
        role="img"
      >
        <title>Gold and black compact mirror, lipstick, and makeup brush</title>
        <defs>
          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E6C98A" />
            <stop offset="50%" stopColor="#C9A15B" />
            <stop offset="100%" stopColor="#8F6A29" />
          </linearGradient>
          <linearGradient id="mirrorGlass" x1="20%" y1="10%" x2="80%" y2="90%">
            <stop offset="0%" stopColor="#2A2927" />
            <stop offset="45%" stopColor="#161514" />
            <stop offset="100%" stopColor="#090909" />
          </linearGradient>
          <linearGradient id="lipColor" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C97A63" />
            <stop offset="100%" stopColor="#8E3F33" />
          </linearGradient>
          <linearGradient id="brushHair" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#D6B579" />
            <stop offset="60%" stopColor="#493E33" />
            <stop offset="100%" stopColor="#161514" />
          </linearGradient>
        </defs>

        {/* Subtle circular editorial frame */}
        <circle
          cx="210"
          cy="210"
          r="176"
          stroke="url(#goldGrad)"
          strokeWidth="1"
          strokeOpacity="0.45"
        />
        <circle
          cx="210"
          cy="210"
          r="160"
          stroke="#FFFFFF"
          strokeWidth="0.6"
          strokeOpacity="0.12"
        />

        {/* Compact Mirror (Back / Left) */}
        <g transform="translate(55, 70)">
          {/* Mirror Lid (Open top circle) */}
          <circle cx="115" cy="95" r="82" fill="#111110" stroke="url(#goldGrad)" strokeWidth="4" />
          <circle cx="115" cy="95" r="70" fill="url(#mirrorGlass)" stroke="#C9A15B" strokeWidth="1" strokeOpacity="0.5" />
          {/* Diagonal mirror reflection */}
          <path d="M72 62 L122 42 L135 48 L78 76 Z" fill="#FFFFFF" fillOpacity="0.08" />
          <path d="M84 95 L155 58 L160 66 L88 106 Z" fill="#FFFFFF" fillOpacity="0.05" />

          {/* Mirror Hinge */}
          <rect x="92" y="172" width="46" height="10" rx="2" fill="url(#goldGrad)" />

          {/* Compact Base with pressed powder */}
          <ellipse cx="115" cy="240" rx="84" ry="54" fill="#0B0B0B" stroke="url(#goldGrad)" strokeWidth="4" />
          <ellipse cx="115" cy="238" rx="68" ry="42" fill="#231D18" stroke="#C9A15B" strokeWidth="1" strokeOpacity="0.6" />
          <ellipse cx="115" cy="238" rx="60" ry="35" fill="#D2AC88" fillOpacity="0.22" />
          {/* Subtle monogram inside powder */}
          <text
            x="115"
            y="244"
            textAnchor="middle"
            fill="#C9A15B"
            fillOpacity="0.6"
            fontFamily="Georgia, serif"
            fontSize="16"
            letterSpacing="4"
          >
            PM
          </text>
        </g>

        {/* Luxury Lipstick (Front Right) */}
        <g transform="translate(244, 155) rotate(-7)">
          {/* Bullet */}
          <path
            d="M18 34 C18 14, 48 0, 52 14 L52 54 L18 54 Z"
            fill="url(#lipColor)"
          />
          <path d="M24 22 C28 14, 42 10, 46 16" stroke="#F4D3C8" strokeWidth="1.5" strokeOpacity="0.45" />
          {/* Gold collar */}
          <rect x="14" y="54" width="42" height="54" rx="1.5" fill="url(#goldGrad)" />
          <line x1="14" y1="68" x2="56" y2="68" stroke="#0B0B0B" strokeWidth="1" strokeOpacity="0.35" />
          {/* Matte black base */}
          <rect x="12" y="108" width="46" height="92" rx="2" fill="#0B0B0B" stroke="url(#goldGrad)" strokeWidth="2" />
          <rect x="20" y="116" width="8" height="76" fill="#FFFFFF" fillOpacity="0.06" />
        </g>

        {/* Sculpted Powder Brush (Diagonal Right) */}
        <g transform="translate(310, 74) rotate(18)">
          {/* Soft domed bristles */}
          <path
            d="M8 78 C2 36, 12 4, 30 4 C48 4, 58 36, 52 78 Z"
            fill="url(#brushHair)"
          />
          {/* Gold ferrule */}
          <rect x="14" y="78" width="32" height="44" rx="1" fill="url(#goldGrad)" />
          <line x1="14" y1="88" x2="46" y2="88" stroke="#0B0B0B" strokeWidth="1" strokeOpacity="0.3" />
          <line x1="14" y1="112" x2="46" y2="112" stroke="#0B0B0B" strokeWidth="1" strokeOpacity="0.3" />
          {/* Matte black tapered handle */}
          <path
            d="M17 122 L43 122 L38 282 C37 290, 23 290, 22 282 Z"
            fill="#0B0B0B"
            stroke="url(#goldGrad)"
            strokeWidth="1.5"
          />
        </g>

        {/* Minimalist hairline accent */}
        <line x1="90" y1="362" x2="330" y2="362" stroke="url(#goldGrad)" strokeWidth="1" strokeOpacity="0.45" />
      </svg>
    </div>
  );
};
