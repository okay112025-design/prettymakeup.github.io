import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  ExternalLink,
  GripVertical,
  Instagram,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { GalleryItem, GalleryUploadDraftItem, InstagramEmbedItem } from '../../types';
import { resolveAssetUrl } from '../../utils/assets';

interface GalleryAdminTabProps {
  items: GalleryItem[];
  loading: boolean;
  uploadQueue: GalleryUploadDraftItem[];
  uploading: boolean;
  uploadProgress: number | null;
  captionDrafts: Record<string, string>;
  onAddFilesToQueue: (files: FileList) => void;
  onUpdateQueueCaption: (localId: string, caption: string) => void;
  onRemoveFromQueue: (localId: string) => void;
  onUploadQueue: () => void;
  onCaptionDraftChange: (id: string, caption: string) => void;
  onSaveCaption: (item: GalleryItem) => void;
  onReorder: (ordered: GalleryItem[]) => void;
  onRequestDelete: (item: GalleryItem) => void;
  instagramEmbeds: InstagramEmbedItem[];
  igUrlDraft: string;
  igCaptionDraft: string;
  addingIgEmbed: boolean;
  onIgUrlDraftChange: (val: string) => void;
  onIgCaptionDraftChange: (val: string) => void;
  onAddInstagramEmbed: () => void;
  onReorderInstagramEmbeds: (ordered: InstagramEmbedItem[]) => void;
  onRequestDeleteInstagramEmbed: (item: InstagramEmbedItem) => void;
}

export const GalleryAdminTab: React.FC<GalleryAdminTabProps> = ({
  items,
  loading,
  uploadQueue,
  uploading,
  uploadProgress,
  captionDrafts,
  onAddFilesToQueue,
  onUpdateQueueCaption,
  onRemoveFromQueue,
  onUploadQueue,
  onCaptionDraftChange,
  onSaveCaption,
  onReorder,
  onRequestDelete,
  instagramEmbeds,
  igUrlDraft,
  igCaptionDraft,
  addingIgEmbed,
  onIgUrlDraftChange,
  onIgCaptionDraftChange,
  onAddInstagramEmbed,
  onReorderInstagramEmbeds,
  onRequestDeleteInstagramEmbed,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const moveInstagramItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= instagramEmbeds.length) return;
    const copy = [...instagramEmbeds];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onReorderInstagramEmbeds(copy);
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onReorder(copy);
  };

  const handleDrop = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    const copy = [...items];
    const [moved] = copy.splice(dragIndex, 1);
    copy.splice(targetIndex, 0, moved);
    setDragIndex(null);
    onReorder(copy);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif-display text-2xl sm:text-3xl text-[#161514]">
          Studio Gallery
        </h2>
        <p className="mt-1 text-base text-[#5D5A56]">
          Upload several photos at once, add an optional caption, and arrange the order shown under &ldquo;Our work&rdquo;.
        </p>
      </div>

      {/* Multi-photo picker */}
      <div className="bg-white border border-[#D9D5CF] border-t-4 border-t-[#C9A15B] rounded-[2px] p-5 sm:p-8 space-y-5">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onAddFilesToQueue(e.target.files);
            }
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full min-h-[140px] p-6 border-2 border-dashed border-[#D9D5CF] hover:border-[#C9A15B] rounded-[2px] bg-[#EFEEEC]/50 flex flex-col items-center justify-center text-center transition-colors"
        >
          <Camera className="w-8 h-8 text-[#8C6724]" aria-hidden="true" />
          <span className="mt-2 text-base font-bold text-[#161514]">
            Tap to pick one or several photos
          </span>
          <span className="mt-1 text-sm text-[#5D5A56]">
            Photos are automatically compressed before upload
          </span>
        </button>

        {uploadQueue.length > 0 && (
          <div className="space-y-4">
            <p className="text-sm font-bold text-[#161514]">
              Ready to upload ({uploadQueue.length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {uploadQueue.map((queued) => (
                <div
                  key={queued.localId}
                  className="border border-[#D9D5CF] rounded-[2px] p-3 flex gap-3 items-start bg-white"
                >
                  <img
                    src={queued.previewUrl}
                    alt="Queued gallery preview"
                    className="w-20 h-24 object-cover rounded-[2px] shrink-0 bg-[#EFEEEC]"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#5D5A56] truncate">
                        {queued.file.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveFromQueue(queued.localId)}
                        aria-label="Remove photo from upload queue"
                        className="p-1 text-[#5D5A56] hover:text-[#9E2A2B]"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={140}
                      value={queued.caption}
                      onChange={(e) =>
                        onUpdateQueueCaption(queued.localId, e.target.value)
                      }
                      placeholder="Optional caption (e.g. Bridal soft glow)"
                      className="w-full min-h-[42px] px-3 border border-[#D9D5CF] rounded-[2px] text-sm text-[#161514]"
                    />
                  </div>
                </div>
              ))}
            </div>

            {uploadProgress !== null && (
              <div>
                <div className="flex justify-between text-xs font-bold text-[#5D5A56] mb-1">
                  <span>Uploading gallery photos...</span>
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

            <button
              type="button"
              disabled={uploading}
              onClick={onUploadQueue}
              className="w-full min-h-[52px] px-6 bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B] text-sm font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors disabled:opacity-60"
            >
              {uploading ? 'Uploading...' : `Upload ${uploadQueue.length} photo${uploadQueue.length > 1 ? 's' : ''} to website`}
            </button>
          </div>
        )}
      </div>

      {/* Existing Gallery Items */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-28 bg-white border border-[#D9D5CF] rounded-[2px] animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-[#D9D5CF] rounded-[2px] p-8 text-center">
          <p className="text-base text-[#5D5A56]">
            No studio photos uploaded yet. Pick photos above to show your work.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#5D5A56]">
            {items.length} Studio {items.length === 1 ? 'Photo' : 'Photos'} — drag or use arrows to reorder
          </p>
          <ul className="space-y-3">
            {items.map((item, index) => {
              const draftCaption =
                captionDrafts[item.id] !== undefined
                  ? captionDrafts[item.id]
                  : item.caption;
              const isDirty = draftCaption !== item.caption;

              return (
                <li
                  key={item.id}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(index)}
                  className={`bg-white border rounded-[2px] p-4 flex flex-col md:flex-row md:items-center gap-4 ${
                    dragIndex === index ? 'border-[#C9A15B] opacity-75' : 'border-[#D9D5CF]'
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span
                      className="hidden sm:inline-flex text-[#5D5A56] cursor-grab shrink-0"
                      aria-hidden="true"
                    >
                      <GripVertical className="w-5 h-5" />
                    </span>
                    <img
                      src={resolveAssetUrl(item.imageUrl)}
                      alt={item.caption || 'Studio photo'}
                      referrerPolicy="no-referrer"
                      className="w-20 h-24 object-cover rounded-[2px] border border-[#EFEEEC] shrink-0 bg-[#EFEEEC]"
                    />
                    <div className="flex-1 min-w-0 space-y-2">
                      <label
                        htmlFor={`gal-cap-${item.id}`}
                        className="block text-xs font-bold uppercase tracking-wider text-[#5D5A56]"
                      >
                        Caption (optional)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id={`gal-cap-${item.id}`}
                          type="text"
                          maxLength={140}
                          value={draftCaption}
                          onChange={(e) =>
                            onCaptionDraftChange(item.id, e.target.value)
                          }
                          placeholder="Add a short caption..."
                          className="flex-1 min-h-[44px] px-3 border border-[#D9D5CF] rounded-[2px] text-sm text-[#161514]"
                        />
                        {isDirty && (
                          <button
                            type="button"
                            onClick={() => onSaveCaption(item)}
                            className="min-h-[44px] px-4 bg-[#0B0B0B] text-white text-xs font-bold uppercase tracking-wider rounded-[2px] inline-flex items-center justify-center gap-1.5"
                          >
                            <Check className="w-4 h-4 text-[#C9A15B]" aria-hidden="true" />
                            <span>Save</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveItem(index, -1)}
                      disabled={index === 0}
                      aria-label="Move photo up"
                      className="min-w-[44px] min-h-[44px] border border-[#D9D5CF] rounded-[2px] inline-flex items-center justify-center text-[#161514] hover:border-[#C9A15B] disabled:opacity-35"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(index, 1)}
                      disabled={index === items.length - 1}
                      aria-label="Move photo down"
                      className="min-w-[44px] min-h-[44px] border border-[#D9D5CF] rounded-[2px] inline-flex items-center justify-center text-[#161514] hover:border-[#C9A15B] disabled:opacity-35"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(item)}
                      className="min-h-[44px] px-3.5 border border-[#D9D5CF] hover:border-[#9E2A2B] hover:text-[#9E2A2B] rounded-[2px] inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5D5A56]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Instagram Post / Reel / Profile Embeds */}
      <div className="bg-white border border-[#D9D5CF] border-t-4 border-t-[#C9A15B] rounded-[2px] p-5 sm:p-8 space-y-5">
        <div className="flex items-start gap-3">
          <Instagram className="w-6 h-6 text-[#8C6724] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="font-serif-display text-xl sm:text-2xl text-[#161514]">
              Embed Instagram Posts or Reels
            </h3>
            <p className="mt-1 text-sm text-[#5D5A56]">
              Paste any public Instagram post (<code className="text-xs">/p/...</code>), Reel (<code className="text-xs">/reel/...</code>), or profile link to display it live inside &ldquo;Our work&rdquo;.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6">
            <label
              htmlFor="ig-embed-url"
              className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-1.5"
            >
              Instagram Link
            </label>
            <input
              id="ig-embed-url"
              type="url"
              value={igUrlDraft}
              onChange={(e) => onIgUrlDraftChange(e.target.value)}
              placeholder="https://www.instagram.com/p/..."
              className="w-full min-h-[48px] px-3.5 border border-[#D9D5CF] rounded-[2px] text-sm text-[#161514]"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="ig-embed-note"
              className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-1.5"
            >
              Short Note (Optional)
            </label>
            <input
              id="ig-embed-note"
              type="text"
              maxLength={100}
              value={igCaptionDraft}
              onChange={(e) => onIgCaptionDraftChange(e.target.value)}
              placeholder="e.g. Bridal soft glam"
              className="w-full min-h-[48px] px-3.5 border border-[#D9D5CF] rounded-[2px] text-sm text-[#161514]"
            />
          </div>

          <div className="sm:col-span-2 flex items-end">
            <button
              type="button"
              disabled={addingIgEmbed}
              onClick={onAddInstagramEmbed}
              className="w-full min-h-[48px] px-4 bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B] text-xs font-bold uppercase tracking-[0.12em] rounded-[2px] inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{addingIgEmbed ? 'Adding...' : 'Add'}</span>
            </button>
          </div>
        </div>

        {instagramEmbeds.length > 0 && (
          <ul className="divide-y divide-[#EFEEEC] border-t border-[#EFEEEC] pt-2">
            {instagramEmbeds.map((item, idx) => (
              <li
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-bold text-[#161514] hover:text-[#8C6724] inline-flex items-center gap-1.5 break-all"
                  >
                    <span>{item.url}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                  {item.caption && (
                    <p className="mt-0.5 text-xs text-[#5D5A56]">{item.caption}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveInstagramItem(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move Instagram embed up"
                    className="min-w-[44px] min-h-[44px] border border-[#D9D5CF] rounded-[2px] inline-flex items-center justify-center text-[#161514] hover:border-[#C9A15B] disabled:opacity-35"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveInstagramItem(idx, 1)}
                    disabled={idx === instagramEmbeds.length - 1}
                    aria-label="Move Instagram embed down"
                    className="min-w-[44px] min-h-[44px] border border-[#D9D5CF] rounded-[2px] inline-flex items-center justify-center text-[#161514] hover:border-[#C9A15B] disabled:opacity-35"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDeleteInstagramEmbed(item)}
                    className="min-h-[44px] px-3.5 border border-[#D9D5CF] hover:border-[#9E2A2B] hover:text-[#9E2A2B] rounded-[2px] inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5D5A56]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
