import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Eye,
  EyeOff,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { PRODUCT_CATEGORIES, Product, ProductCategory, ProductDraft } from '../../types';
import { resolveAssetUrl } from '../../utils/assets';
import { formatLiveNumberInput, formatRWF, parseNumberInput } from '../../utils/format';

interface ProductsAdminTabProps {
  products: Product[];
  loading: boolean;
  draft: ProductDraft;
  onDraftChange: (updater: (prev: ProductDraft) => ProductDraft) => void;
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  uploadProgress: number | null;
  saving: boolean;
  onPickPhoto: (file: File) => void;
  onSaveProduct: () => void;
  onCancelEdit: () => void;
  onEditProduct: (product: Product) => void;
  onToggleVisibility: (product: Product) => void;
  onRequestDelete: (product: Product) => void;
  onReorder: (ordered: Product[]) => void;
}

export const ProductsAdminTab: React.FC<ProductsAdminTabProps> = ({
  products,
  loading,
  draft,
  onDraftChange,
  formOpen,
  onFormOpenChange,
  uploadProgress,
  saving,
  onPickPhoto,
  onSaveProduct,
  onCancelEdit,
  onEditProduct,
  onToggleVisibility,
  onRequestDelete,
  onReorder,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= products.length) return;
    const copy = [...products];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onReorder(copy);
  };

  const handleDrop = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    const copy = [...products];
    const [moved] = copy.splice(dragIndex, 1);
    copy.splice(targetIndex, 0, moved);
    setDragIndex(null);
    onReorder(copy);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-display text-2xl sm:text-3xl text-[#161514]">
            Shop Products
          </h2>
          <p className="mt-1 text-base text-[#5D5A56]">
            Add makeup, skincare, or lashes. Changes appear on your website right away.
          </p>
        </div>

        {!formOpen && (
          <button
            type="button"
            onClick={() => onFormOpenChange(true)}
            className="min-h-[52px] px-6 inline-flex items-center justify-center gap-2 bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B] text-xs sm:text-sm font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors whitespace-nowrap"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>Add product</span>
          </button>
        )}
      </div>

      {/* Numbered Add/Edit Form */}
      {formOpen && (
        <div className="bg-white border border-[#D9D5CF] border-t-4 border-t-[#C9A15B] rounded-[2px] p-5 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-4 border-b border-[#EFEEEC] pb-4">
            <h3 className="font-serif-display text-xl sm:text-2xl text-[#161514]">
              {draft.editingId ? 'Edit product' : 'Add a new product'}
            </h3>
            <button
              type="button"
              onClick={onCancelEdit}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#5D5A56] hover:text-[#161514]"
              aria-label="Close product form"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Step 1: Photo */}
          <div>
            <p className="text-sm font-bold text-[#161514] mb-2">
              Step 1 — Photo
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onPickPhoto(file);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[160px] p-4 border-2 border-dashed border-[#D9D5CF] hover:border-[#C9A15B] rounded-[2px] bg-[#EFEEEC]/50 flex flex-col sm:flex-row items-center justify-center gap-5 text-center sm:text-left transition-colors"
            >
              {draft.imageUrl ? (
                <>
                  <img
                    src={resolveAssetUrl(draft.imageUrl)}
                    alt="Product preview"
                    referrerPolicy="no-referrer"
                    className="w-28 h-28 object-cover rounded-[2px] border border-[#D9D5CF] shrink-0"
                  />
                  <div>
                    <p className="text-base font-bold text-[#161514]">
                      Tap to change photo
                    </p>
                    <p className="mt-1 text-sm text-[#5D5A56]">
                      Pick from your phone gallery or take a new photo. Automatically resized for fast loading.
                    </p>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center py-4">
                  <Camera className="w-8 h-8 text-[#8C6724]" aria-hidden="true" />
                  <span className="mt-2 text-base font-bold text-[#161514]">
                    Tap here to pick or take a photo
                  </span>
                  <span className="mt-1 text-sm text-[#5D5A56]">
                    Square or vertical photos look best
                  </span>
                </div>
              )}
            </button>

            {uploadProgress !== null && (
              <div className="mt-3">
                <div className="flex justify-between text-xs font-bold text-[#5D5A56] mb-1">
                  <span>Uploading photo...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 bg-[#EFEEEC] rounded-[2px] overflow-hidden">
                  <div
                    className="h-full bg-[#C9A15B] transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Name */}
          <div>
            <label
              htmlFor="admin-product-name"
              className="block text-sm font-bold text-[#161514] mb-2"
            >
              Step 2 — Product name
            </label>
            <input
              id="admin-product-name"
              type="text"
              value={draft.name}
              onChange={(e) =>
                onDraftChange((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="e.g. Satin Lip Gloss — Warm Caramel"
              className="w-full min-h-[52px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] bg-white focus:border-[#C9A15B]"
            />
          </div>

          {/* Step 3: Price */}
          <div>
            <label
              htmlFor="admin-product-price"
              className="block text-sm font-bold text-[#161514] mb-2"
            >
              Step 3 — Price (RWF)
            </label>
            <div className="relative">
              <input
                id="admin-product-price"
                type="text"
                inputMode="numeric"
                value={draft.priceInput}
                onChange={(e) =>
                  onDraftChange((prev) => ({
                    ...prev,
                    priceInput: formatLiveNumberInput(e.target.value),
                  }))
                }
                placeholder="12,000"
                className="w-full min-h-[52px] pl-4 pr-16 border border-[#D9D5CF] rounded-[2px] text-base font-bold text-[#161514] tabular-nums bg-white focus:border-[#C9A15B]"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold uppercase tracking-[0.12em] text-[#5D5A56]">
                RWF
              </span>
            </div>
            <p className="mt-1 text-xs text-[#5D5A56]">
              Numbers only. Enter 0 if customers should ask for the price.
              {draft.priceInput && (
                <span className="ml-2 font-bold text-[#8C6724]">
                  Shows as: {formatRWF(parseNumberInput(draft.priceInput))}
                </span>
              )}
            </p>
          </div>

          {/* Step 4: Description */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="admin-product-desc"
                className="block text-sm font-bold text-[#161514]"
              >
                Step 4 — Short description
              </label>
              <span className="text-xs font-bold tabular-nums text-[#5D5A56]">
                {draft.description.length} / 200
              </span>
            </div>
            <textarea
              id="admin-product-desc"
              rows={3}
              maxLength={200}
              value={draft.description}
              onChange={(e) =>
                onDraftChange((prev) => ({
                  ...prev,
                  description: e.target.value.slice(0, 200),
                }))
              }
              placeholder="Write 1–2 short sentences describing what the product does."
              className="w-full p-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] bg-white focus:border-[#C9A15B]"
            />
          </div>

          {/* Category */}
          <div>
            <p className="text-sm font-bold text-[#161514] mb-2">Category</p>
            <div className="flex flex-wrap gap-2">
              {PRODUCT_CATEGORIES.map((category) => {
                const selected = draft.category === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() =>
                      onDraftChange((prev) => ({
                        ...prev,
                        category: category as ProductCategory,
                      }))
                    }
                    className={`min-h-[44px] px-4 text-xs font-bold uppercase tracking-[0.12em] rounded-[2px] border transition-colors ${
                      selected
                        ? 'bg-[#0B0B0B] text-white border-[#0B0B0B]'
                        : 'bg-white text-[#161514] border-[#D9D5CF] hover:border-[#C9A15B]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visibility & Stock Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <button
              type="button"
              role="switch"
              aria-checked={draft.visible}
              onClick={() =>
                onDraftChange((prev) => ({ ...prev, visible: !prev.visible }))
              }
              className={`min-h-[56px] px-4 border rounded-[2px] flex items-center justify-between gap-3 text-left transition-colors ${
                draft.visible
                  ? 'border-[#C9A15B] bg-[#C9A15B]/10'
                  : 'border-[#D9D5CF] bg-white'
              }`}
            >
              <div>
                <p className="text-sm font-bold text-[#161514]">Show on website</p>
                <p className="text-xs text-[#5D5A56]">
                  {draft.visible ? 'Customers can see this item' : 'Hidden from customers'}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-[2px] ${
                  draft.visible
                    ? 'bg-[#0B0B0B] text-white'
                    : 'bg-[#EFEEEC] text-[#5D5A56]'
                }`}
              >
                {draft.visible ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={draft.inStock}
              onClick={() =>
                onDraftChange((prev) => ({ ...prev, inStock: !prev.inStock }))
              }
              className={`min-h-[56px] px-4 border rounded-[2px] flex items-center justify-between gap-3 text-left transition-colors ${
                draft.inStock
                  ? 'border-[#1FA855] bg-[#1FA855]/10'
                  : 'border-[#D9D5CF] bg-white'
              }`}
            >
              <div>
                <p className="text-sm font-bold text-[#161514]">In stock</p>
                <p className="text-xs text-[#5D5A56]">
                  {draft.inStock
                    ? 'Ready to order on WhatsApp'
                    : 'Shows "Out of stock" badge'}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-[2px] ${
                  draft.inStock
                    ? 'bg-[#1FA855] text-white'
                    : 'bg-[#EFEEEC] text-[#5D5A56]'
                }`}
              >
                {draft.inStock ? 'YES' : 'NO'}
              </span>
            </button>
          </div>

          {/* Save Button */}
          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={saving || uploadProgress !== null}
              onClick={onSaveProduct}
              className="flex-1 min-h-[54px] px-6 bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B] text-sm font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save & update website'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={onCancelEdit}
              className="min-h-[54px] px-6 border border-[#D9D5CF] bg-white hover:bg-[#EFEEEC] text-[#161514] text-xs font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Existing Product List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 bg-white border border-[#D9D5CF] rounded-[2px] animate-pulse"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-[#D9D5CF] rounded-[2px] p-8 text-center">
          <p className="text-base text-[#5D5A56]">
            No products yet. Tap &ldquo;Add product&rdquo; above to add your first item.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#5D5A56]">
            {products.length} {products.length === 1 ? 'Product' : 'Products'} — drag or use arrows to change order
          </p>
          <ul className="space-y-3">
            {products.map((product, index) => (
              <li
                key={product.id}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(index)}
                className={`bg-white border rounded-[2px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                  dragIndex === index ? 'border-[#C9A15B] opacity-75' : 'border-[#D9D5CF]'
                }`}
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  <span
                    className="hidden sm:inline-flex text-[#5D5A56] cursor-grab shrink-0"
                    title="Drag to reorder"
                    aria-hidden="true"
                  >
                    <GripVertical className="w-5 h-5" />
                  </span>

                  <img
                    src={resolveAssetUrl(product.imageUrl)}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 object-cover rounded-[2px] border border-[#EFEEEC] bg-[#EFEEEC] shrink-0"
                  />

                  <div className="min-w-0">
                    <h4 className="font-serif-display text-lg text-[#161514] leading-snug break-words">
                      {product.name}
                    </h4>
                    <p className="mt-0.5 text-sm font-bold text-[#8C6724] tabular-nums">
                      {formatRWF(product.price)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5D5A56]">
                      <span>{product.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={product.visible ? 'text-[#161514] font-bold' : ''}>
                        {product.visible ? 'Shown' : 'Hidden'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={product.inStock ? 'text-[#1FA855] font-bold' : 'text-[#9E2A2B] font-bold'}>
                        {product.inStock ? 'In stock' : 'Out of stock'}
                      </span>
                      {product.isSample && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Sample</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Controls */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveItem(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${product.name} up`}
                    className="min-w-[44px] min-h-[44px] border border-[#D9D5CF] rounded-[2px] inline-flex items-center justify-center text-[#161514] hover:border-[#C9A15B] disabled:opacity-35"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(index, 1)}
                    disabled={index === products.length - 1}
                    aria-label={`Move ${product.name} down`}
                    className="min-w-[44px] min-h-[44px] border border-[#D9D5CF] rounded-[2px] inline-flex items-center justify-center text-[#161514] hover:border-[#C9A15B] disabled:opacity-35"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditProduct(product)}
                    className="min-h-[44px] px-3.5 border border-[#D9D5CF] hover:border-[#C9A15B] rounded-[2px] inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#161514]"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleVisibility(product)}
                    className="min-h-[44px] px-3.5 border border-[#D9D5CF] hover:border-[#C9A15B] rounded-[2px] inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#161514]"
                  >
                    {product.visible ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Show</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDelete(product)}
                    className="min-h-[44px] px-3.5 border border-[#D9D5CF] hover:border-[#9E2A2B] hover:text-[#9E2A2B] rounded-[2px] inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5D5A56]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
