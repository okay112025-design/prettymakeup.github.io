import React from 'react';
import { Clock, ExternalLink, MapPin, Phone } from 'lucide-react';
import { BUSINESS_INFO } from '../data/seed';
import { SiteSettings } from '../types';
import { buildTelHref } from '../utils/whatsapp';

interface VisitUsSectionProps {
  settings: SiteSettings;
}

export const VisitUsSection: React.FC<VisitUsSectionProps> = ({ settings }) => {
  const { lat, lng } = BUSINESS_INFO.coordinates;
  const embedSrc = `https://maps.google.com/maps?q=${lat},${lng}&z=17&output=embed`;

  return (
    <section id="visit" className="bg-[#EFEEEC] py-16 sm:py-24 border-t border-[#D9D5CF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#8C6724]">
            Location
          </p>
          <h2 className="mt-2 font-serif-display font-semibold text-3xl sm:text-4xl text-[#161514] [text-wrap:balance]">
            Visit <span className="italic font-medium text-[#8C6724]">Our Studio</span>
          </h2>
          <p className="mt-3 text-base text-[#5D5A56]">
            Find us at Ikaze House on KG 11 Avenue in Kigali, open seven days a week.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Map Iframe */}
          <div className="lg:col-span-7 bg-white border border-[#D9D5CF] rounded-[2px] overflow-hidden min-h-[320px] sm:min-h-[380px]">
            <iframe
              title="Pretty Makeup Kigali location on Google Maps"
              src={embedSrc}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full min-h-[320px] sm:min-h-[380px] border-0"
              allowFullScreen
            />
          </div>

          {/* Address, Hours & Phones */}
          <div className="lg:col-span-5 bg-white border border-[#D9D5CF] border-t-4 border-t-[#C9A15B] rounded-[2px] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-[#8C6724] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5D5A56]">
                    Address
                  </h3>
                  <p className="mt-1 text-base font-bold text-[#161514]">
                    {BUSINESS_INFO.address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Clock className="w-5 h-5 text-[#8C6724] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5D5A56]">
                    Opening Hours
                  </h3>
                  <p className="mt-1 text-base text-[#161514]">
                    {settings.hours || BUSINESS_INFO.hours}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Phone className="w-5 h-5 text-[#8C6724] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5D5A56]">
                    Phone &amp; WhatsApp
                  </h3>
                  <ul className="mt-1 space-y-1.5">
                    {settings.phones.map((phone) => (
                      <li key={phone}>
                        <a
                          href={buildTelHref(phone)}
                          className="text-base font-bold text-[#161514] hover:text-[#8C6724] transition-colors"
                        >
                          {phone}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <a
              href={BUSINESS_INFO.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] px-6 inline-flex items-center justify-center gap-2 bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B] text-xs font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
