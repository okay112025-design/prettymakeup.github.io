import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ServiceCategoryDoc } from '../../types';
import { formatLiveNumberInput, formatRWF, parseNumberInput } from '../../utils/format';

interface ServicesAdminTabProps {
  categories: ServiceCategoryDoc[];
  hasUnsavedChanges: boolean;
  saving: boolean;
  onChangeCategories: (next: ServiceCategoryDoc[]) => void;
  onSaveAll: () => void;
}

export const ServicesAdminTab: React.FC<ServicesAdminTabProps> = ({
  categories,
  hasUnsavedChanges,
  saving,
  onChangeCategories,
  onSaveAll,
}) => {
  const [activeCatId, setActiveCatId] = useState<string>(categories[0]?.id || 'makeup-lessons');

  const activeCategory =
    categories.find((c) => c.id === activeCatId) || categories[0];

  const updateItem = (
    catId: string,
    groupId: string,
    itemId: string,
    patch: { name?: string; price?: number }
  ) => {
    const next = categories.map((cat) => {
      if (cat.id !== catId) return cat;
      return {
        ...cat,
        groups: cat.groups.map((grp) => {
          if (grp.id !== groupId) return grp;
          return {
            ...grp,
            items: grp.items.map((item) =>
              item.id === itemId ? { ...item, ...patch } : item
            ),
          };
        }),
      };
    });
    onChangeCategories(next);
  };

  const addItem = (catId: string, groupId: string) => {
    const next = categories.map((cat) => {
      if (cat.id !== catId) return cat;
      return {
        ...cat,
        groups: cat.groups.map((grp) => {
          if (grp.id !== groupId) return grp;
          return {
            ...grp,
            items: [
              ...grp.items,
              {
                id: `svc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: 'New treatment',
                price: 15000,
              },
            ],
          };
        }),
      };
    });
    onChangeCategories(next);
  };

  const removeItem = (catId: string, groupId: string, itemId: string) => {
    const next = categories.map((cat) => {
      if (cat.id !== catId) return cat;
      return {
        ...cat,
        groups: cat.groups.map((grp) => {
          if (grp.id !== groupId) return grp;
          return {
            ...grp,
            items: grp.items.filter((item) => item.id !== itemId),
          };
        }),
      };
    });
    onChangeCategories(next);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-display text-2xl sm:text-3xl text-[#161514]">
            Services &amp; Prices
          </h2>
          <p className="mt-1 text-base text-[#5D5A56]">
            Edit treatment names or RWF prices, mark items as &ldquo;Ask for price&rdquo;, or add new treatments.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={onSaveAll}
          className={`min-h-[52px] px-6 text-xs sm:text-sm font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors whitespace-nowrap disabled:opacity-60 ${
            hasUnsavedChanges
              ? 'bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B]'
              : 'bg-[#0B0B0B] hover:bg-[#161514] text-white'
          }`}
        >
          {saving
            ? 'Saving...'
            : hasUnsavedChanges
              ? 'Save & update website'
              : 'Saved on website'}
        </button>
      </div>

      {/* Category Switcher */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
        {categories.map((cat) => {
          const isActive = cat.id === activeCategory?.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCatId(cat.id)}
              className={`min-h-[48px] px-4 text-xs font-bold uppercase tracking-[0.12em] rounded-[2px] border transition-colors ${
                isActive
                  ? 'bg-[#0B0B0B] text-white border-[#0B0B0B]'
                  : 'bg-white text-[#161514] border-[#D9D5CF] hover:border-[#C9A15B]'
              }`}
            >
              {cat.tab}
            </button>
          );
        })}
      </div>

      {/* Groups Editor */}
      {activeCategory && (
        <div className="space-y-6">
          {activeCategory.groups.map((group) => (
            <div
              key={group.id}
              className="bg-white border border-[#D9D5CF] border-t-4 border-t-[#C9A15B] rounded-[2px] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEEEC] pb-3">
                <h3 className="font-serif-display text-xl text-[#161514]">
                  {group.title}
                </h3>
                <button
                  type="button"
                  onClick={() => addItem(activeCategory.id, group.id)}
                  className="min-h-[44px] px-4 border border-[#C9A15B] text-[#8C6724] hover:bg-[#C9A15B] hover:text-[#0B0B0B] text-xs font-bold uppercase tracking-[0.12em] rounded-[2px] inline-flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add treatment</span>
                </button>
              </div>

              <div className="space-y-4">
                {group.items.map((item) => {
                  const askForPrice = item.price <= 0;
                  return (
                    <div
                      key={item.id}
                      className="p-4 border border-[#EFEEEC] rounded-[2px] bg-[#EFEEEC]/35 flex flex-col lg:flex-row lg:items-center gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <label
                          htmlFor={`svc-name-${item.id}`}
                          className="block text-xs font-bold uppercase tracking-wider text-[#5D5A56] mb-1"
                        >
                          Treatment name
                        </label>
                        <input
                          id={`svc-name-${item.id}`}
                          type="text"
                          value={item.name}
                          onChange={(e) =>
                            updateItem(activeCategory.id, group.id, item.id, {
                              name: e.target.value,
                            })
                          }
                          className="w-full min-h-[48px] px-3.5 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] bg-white"
                        />
                      </div>

                      <div className="w-full lg:w-44">
                        <label
                          htmlFor={`svc-price-${item.id}`}
                          className="block text-xs font-bold uppercase tracking-wider text-[#5D5A56] mb-1"
                        >
                          Price (RWF)
                        </label>
                        <input
                          id={`svc-price-${item.id}`}
                          type="text"
                          inputMode="numeric"
                          disabled={askForPrice}
                          value={
                            askForPrice
                              ? 'Ask for price'
                              : formatLiveNumberInput(String(item.price))
                          }
                          onChange={(e) =>
                            updateItem(activeCategory.id, group.id, item.id, {
                              price: parseNumberInput(e.target.value),
                            })
                          }
                          className="w-full min-h-[48px] px-3.5 border border-[#D9D5CF] rounded-[2px] text-base font-bold tabular-nums text-[#161514] bg-white disabled:bg-[#EFEEEC] disabled:text-[#5D5A56]"
                        />
                      </div>

                      <div className="flex items-end gap-2 pt-1 lg:pt-5">
                        <button
                          type="button"
                          onClick={() =>
                            updateItem(activeCategory.id, group.id, item.id, {
                              price: askForPrice ? 15000 : 0,
                            })
                          }
                          className={`min-h-[48px] px-3.5 border rounded-[2px] text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
                            askForPrice
                              ? 'bg-[#0B0B0B] text-white border-[#0B0B0B]'
                              : 'bg-white text-[#161514] border-[#D9D5CF] hover:border-[#C9A15B]'
                          }`}
                        >
                          {askForPrice ? 'Ask for price: ON' : 'Ask for price'}
                        </button>

                        <button
                          type="button"
                          onClick={() => removeItem(activeCategory.id, group.id, item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="min-w-[48px] min-h-[48px] border border-[#D9D5CF] hover:border-[#9E2A2B] hover:text-[#9E2A2B] rounded-[2px] inline-flex items-center justify-center text-[#5D5A56] bg-white"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <span className="sr-only">
                        Current price display: {formatRWF(item.price)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {hasUnsavedChanges && (
        <div className="pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={onSaveAll}
            className="w-full min-h-[54px] px-6 bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B] text-sm font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save & update website'}
          </button>
        </div>
      )}
    </div>
  );
};
