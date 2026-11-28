import React, { useEffect, useState } from 'react';
import { ServiceCategoryDoc } from '../types';
import { formatRWF } from '../utils/format';

interface ServicesMenuSectionProps {
  categories: ServiceCategoryDoc[];
  loading?: boolean;
  onBookService: (serviceLabel: string) => void;
}

export const ServicesMenuSection: React.FC<ServicesMenuSectionProps> = ({
  categories,
  loading = false,
  onBookService,
}) => {
  const [activeTabId, setActiveTabId] = useState<string>(categories[0]?.id || '');

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === activeTabId)) {
      setActiveTabId(categories[0].id);
    }
  }, [categories, activeTabId]);

  const activeCategory = categories.find((c) => c.id === activeTabId) || categories[0];

  return (
    <section id="services" className="bg-white py-16 sm:py-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#8C6724]">
            Salon Menu
          </p>
          <h2 className="mt-2 font-serif-display font-semibold text-3xl sm:text-4xl text-[#161514] [text-wrap:balance]">
            Services &amp; <span className="italic font-medium text-[#8C6724]">Prices</span>
          </h2>
          <p className="mt-3 text-base text-[#5D5A56]">
            Select a category below and tap Book on any treatment to reserve your time via WhatsApp.
          </p>
        </div>

        {/* 4 Category Tabs */}
        <div
          role="tablist"
          aria-label="Service categories"
          className="mt-10 grid grid-cols-2 sm:flex sm:flex-wrap sm:justify-center gap-2 sm:gap-3"
        >
          {categories.map((cat) => {
            const isActive = cat.id === activeCategory?.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`panel-${cat.id}`}
                id={`tab-${cat.id}`}
                onClick={() => setActiveTabId(cat.id)}
                className={`min-h-[48px] px-4 sm:px-6 text-xs sm:text-sm font-bold uppercase tracking-[0.12em] rounded-[2px] border transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0B0B0B] text-white border-[#0B0B0B]'
                    : 'bg-white text-[#161514] border-[#D9D5CF] hover:border-[#C9A15B] hover:text-[#8C6724]'
                }`}
              >
                {cat.tab}
              </button>
            );
          })}
        </div>

        {/* Printed Salon Menu Card */}
        {loading ? (
          <div className="mt-8 bg-white border border-[#D9D5CF] border-t-4 border-t-[#C9A15B] rounded-[2px] p-6 sm:p-10 space-y-5 animate-pulse">
            <div className="h-6 w-40 bg-[#EFEEEC]" />
            <div className="h-5 w-full bg-[#EFEEEC]" />
            <div className="h-5 w-full bg-[#EFEEEC]" />
            <div className="h-5 w-4/5 bg-[#EFEEEC]" />
          </div>
        ) : activeCategory ? (
          <div
            role="tabpanel"
            id={`panel-${activeCategory.id}`}
            aria-labelledby={`tab-${activeCategory.id}`}
            className="mt-8 bg-white border border-[#D9D5CF] border-t-4 border-t-[#C9A15B] rounded-[2px] p-5 sm:p-10 shadow-sm"
          >
            <div className="space-y-10">
              {activeCategory.groups.map((group) => (
                <div key={group.id}>
                  <div className="flex items-baseline justify-between border-b border-[#D9D5CF] pb-3 mb-4">
                    <h3 className="font-serif-display font-semibold text-xl sm:text-2xl text-[#161514]">
                      {group.title}
                    </h3>
                    <span className="text-xs uppercase tracking-[0.16em] text-[#5D5A56]">
                      RWF
                    </span>
                  </div>

                  {group.items.length === 0 ? (
                    <p className="text-sm text-[#5D5A56] py-2">
                      No treatments listed in this section yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#EFEEEC]">
                      {group.items.map((item) => {
                        const bookingLabel =
                          item.detail && item.detail !== group.title
                            ? `${item.name} — ${item.detail}`
                            : group.title.toLowerCase().includes('lash')
                              ? `${item.name} lash extensions`
                              : item.name;

                        return (
                          <li
                            key={item.id}
                            className="py-3.5 flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2"
                          >
                            <div className="flex items-baseline flex-1 min-w-[200px]">
                              <span className="text-base font-normal text-[#161514]">
                                {item.name}
                              </span>
                              <span className="menu-leader hidden sm:block" aria-hidden="true" />
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto shrink-0">
                              <span className="text-sm sm:text-base font-bold text-[#8C6724] tabular-nums whitespace-nowrap">
                                {formatRWF(item.price)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onBookService(bookingLabel)}
                                className="min-h-[40px] min-w-[76px] px-4 border border-[#C9A15B] text-[#8C6724] hover:bg-[#C9A15B] hover:text-[#0B0B0B] text-xs font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors whitespace-nowrap"
                              >
                                Book
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
};
