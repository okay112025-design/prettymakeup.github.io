import React, { useMemo, useState } from 'react';
import { MessageCircle, Sparkles } from 'lucide-react';
import { PRODUCT_CATEGORIES, Product, ProductCategory } from '../types';
import { resolveAssetUrl } from '../utils/assets';
import { formatRWF } from '../utils/format';
import { buildProductOrderMessage, buildWhatsAppUrl } from '../utils/whatsapp';

interface ShopSectionProps {
  products: Product[];
  whatsappNumber: string;
  loading?: boolean;
}

export const ShopSection: React.FC<ShopSectionProps> = ({
  products,
  whatsappNumber,
  loading = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visibleProducts = useMemo(
    () => products.filter((p) => p.visible),
    [products]
  );

  const activeCategories = useMemo(() => {
    const present = new Set(visibleProducts.map((p) => p.category));
    return PRODUCT_CATEGORIES.filter((cat) => present.has(cat));
  }, [visibleProducts]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'All') return visibleProducts;
    return visibleProducts.filter((p) => p.category === selectedCategory);
  }, [visibleProducts, selectedCategory]);

  const generalShopWaUrl = buildWhatsAppUrl(
    "Hello Pretty Makeup! I'd like to ask which beauty products are currently in stock.",
    whatsappNumber
  );

  return (
    <section id="shop" className="bg-[#EFEEEC] py-16 sm:py-24 border-y border-[#D9D5CF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#8C6724]">
            Curated Boutique
          </p>
          <h2 className="mt-2 font-serif-display font-semibold text-3xl sm:text-4xl text-[#161514] [text-wrap:balance]">
            Shop <span className="italic font-medium text-[#8C6724]">Beauty Essentials</span>
          </h2>
          <p className="mt-3 text-base text-[#5D5A56]">
            Order salon-tested makeup, skincare, and lashes directly on WhatsApp for pickup in Kigali or local delivery.
          </p>
        </div>

        {/* Category Filter Chips */}
        {visibleProducts.length > 0 && (
          <div
            role="group"
            aria-label="Filter products by category"
            className="mt-9 flex flex-wrap items-center justify-center gap-2"
          >
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`min-h-[44px] px-4 text-xs font-bold uppercase tracking-[0.14em] rounded-[2px] border transition-colors whitespace-nowrap ${
                selectedCategory === 'All'
                  ? 'bg-[#0B0B0B] text-white border-[#0B0B0B]'
                  : 'bg-white text-[#161514] border-[#D9D5CF] hover:border-[#C9A15B]'
              }`}
            >
              All ({visibleProducts.length})
            </button>
            {activeCategories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[44px] px-4 text-xs font-bold uppercase tracking-[0.14em] rounded-[2px] border transition-colors whitespace-nowrap ${
                  selectedCategory === category
                    ? 'bg-[#0B0B0B] text-white border-[#0B0B0B]'
                    : 'bg-white text-[#161514] border-[#D9D5CF] hover:border-[#C9A15B]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        {/* Loading Skeleton */}
        {loading ? (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="bg-white border border-[#D9D5CF] rounded-[2px] overflow-hidden animate-pulse"
              >
                <div className="aspect-square bg-[#E2DFD9]" />
                <div className="p-5 space-y-3">
                  <div className="h-4 w-24 bg-[#EFEEEC]" />
                  <div className="h-5 w-3/4 bg-[#EFEEEC]" />
                  <div className="h-12 w-full bg-[#EFEEEC]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          /* Empty State */
          <div className="mt-10 max-w-xl mx-auto bg-white border border-[#D9D5CF] rounded-[2px] p-8 sm:p-10 text-center">
            <p className="font-serif-display text-2xl text-[#161514]">
              Beauty Boutique
            </p>
            <p className="mt-3 text-base text-[#5D5A56]">
              New products are coming soon. Ask us on WhatsApp what is in stock.
            </p>
            <a
              href={generalShopWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 min-h-[48px] px-6 inline-flex items-center justify-center gap-2 bg-[#1FA855] hover:bg-[#178A44] text-white text-xs font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Ask on WhatsApp</span>
            </a>
          </div>
        ) : (
          /* Product Grid */
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => {
              const showFallback = !product.imageUrl || failedImages[product.id];
              const waMessage = buildProductOrderMessage(
                product.name,
                product.price,
                product.inStock
              );
              const waUrl = buildWhatsAppUrl(waMessage, whatsappNumber);

              return (
                <article
                  key={product.id}
                  className="bg-white border border-[#D9D5CF] rounded-[2px] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {/* 1:1 Image */}
                  <div className="relative aspect-square w-full bg-[#F7F6F3] overflow-hidden border-b border-[#EFEEEC]">
                    {showFallback ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#161514] to-[#2C2A27] text-white">
                        <Sparkles className="w-7 h-7 text-[#C9A15B]" aria-hidden="true" />
                        <span className="mt-2 font-serif-display text-sm text-[#E7E6E3]">
                          {product.name}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={resolveAssetUrl(product.imageUrl)}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    )}
                    {!product.inStock && (
                      <span className="absolute top-3 left-3 bg-[#0B0B0B]/90 text-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] rounded-[2px]">
                        Out of stock
                      </span>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#5D5A56]">
                      <span className="uppercase tracking-[0.14em] font-bold">
                        {product.category}
                      </span>
                      {product.isSample && (
                        <span className="uppercase tracking-[0.14em] text-[#8C6724] font-bold">
                          Sample
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 font-serif-display font-semibold text-lg text-[#161514] leading-snug">
                      {product.name}
                    </h3>

                    <p className="mt-1.5 text-base font-bold text-[#8C6724] tabular-nums">
                      {formatRWF(product.price)}
                    </p>

                    <p className="mt-2.5 text-sm text-[#5D5A56] leading-relaxed flex-1">
                      {product.description}
                    </p>

                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`mt-5 min-h-[48px] px-4 w-full inline-flex items-center justify-center gap-2 text-white text-xs font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors ${
                        product.inStock
                          ? 'bg-[#1FA855] hover:bg-[#178A44]'
                          : 'bg-[#5D5A56] hover:bg-[#161514]'
                      }`}
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {product.inStock ? 'Order on WhatsApp' : 'Ask when available'}
                      </span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
