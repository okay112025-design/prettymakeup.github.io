import React, { useRef } from 'react';
import { Camera, RefreshCw, RotateCcw } from 'lucide-react';
import { SiteSettings } from '../../types';
import { resolveAssetUrl } from '../../utils/assets';

interface SettingsAdminTabProps {
  draft: SiteSettings;
  onDraftChange: (updater: (prev: SiteSettings) => SiteSettings) => void;
  heroProgress: number | null;
  saving: boolean;
  syncingSocial: boolean;
  socialSyncMessage: string | null;
  onPickHeroPhoto: (file: File) => void;
  onClearHeroPhoto: () => void;
  onSaveSettings: () => void;
  onRefreshSocialNow: () => void;
}

export const SettingsAdminTab: React.FC<SettingsAdminTabProps> = ({
  draft,
  onDraftChange,
  heroProgress,
  saving,
  syncingSocial,
  socialSyncMessage,
  onPickHeroPhoto,
  onClearHeroPhoto,
  onSaveSettings,
  onRefreshSocialNow,
}) => {
  const heroInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif-display text-2xl sm:text-3xl text-[#161514]">
          Studio Settings
        </h2>
        <p className="mt-1 text-base text-[#5D5A56]">
          Update your hero photo, phone numbers, opening hours, announcement banner, and social feeds.
        </p>
      </div>

      {/* Hero Photo Card */}
      <div className="bg-white border border-[#D9D5CF] border-t-4 border-t-[#C9A15B] rounded-[2px] p-5 sm:p-8 space-y-4">
        <h3 className="font-serif-display text-xl text-[#161514]">
          Hero Photo
        </h3>
        <p className="text-sm text-[#5D5A56]">
          Shown on the right side of the top banner. If left empty, the website displays the gold-and-black beauty illustration.
        </p>

        <input
          ref={heroInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onPickHeroPhoto(file);
            e.target.value = '';
          }}
        />

        <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
          <button
            type="button"
            onClick={() => heroInputRef.current?.click()}
            className="flex-1 min-h-[120px] p-4 border-2 border-dashed border-[#D9D5CF] hover:border-[#C9A15B] rounded-[2px] bg-[#EFEEEC]/50 flex items-center justify-center gap-4 transition-colors"
          >
            {draft.heroImageUrl ? (
              <>
                <img
                  src={resolveAssetUrl(draft.heroImageUrl)}
                  alt="Hero preview"
                  referrerPolicy="no-referrer"
                  className="w-20 h-24 object-cover rounded-[2px] border border-[#D9D5CF] shrink-0"
                />
                <span className="text-sm font-bold text-[#161514]">
                  Tap to change hero photo
                </span>
              </>
            ) : (
              <div className="flex flex-col items-center py-2">
                <Camera className="w-7 h-7 text-[#8C6724]" aria-hidden="true" />
                <span className="mt-2 text-sm font-bold text-[#161514]">
                  Upload a custom hero photo
                </span>
              </div>
            )}
          </button>

          {draft.heroImageUrl && (
            <button
              type="button"
              onClick={onClearHeroPhoto}
              className="min-h-[48px] px-4 border border-[#D9D5CF] hover:border-[#C9A15B] rounded-[2px] inline-flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-[#161514]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Use default illustration</span>
            </button>
          )}
        </div>

        {heroProgress !== null && (
          <div>
            <div className="flex justify-between text-xs font-bold text-[#5D5A56] mb-1">
              <span>Uploading hero photo...</span>
              <span>{heroProgress}%</span>
            </div>
            <div className="w-full h-2 bg-[#EFEEEC] rounded-[2px] overflow-hidden">
              <div
                className="h-full bg-[#C9A15B] transition-all duration-200"
                style={{ width: `${heroProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Contact, Hours & Banner */}
      <div className="bg-white border border-[#D9D5CF] rounded-[2px] p-5 sm:p-8 space-y-5">
        <h3 className="font-serif-display text-xl text-[#161514]">
          Business Details &amp; Announcement Banner
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="set-phone-1"
              className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
            >
              Main Phone (Calls &amp; Display)
            </label>
            <input
              id="set-phone-1"
              type="text"
              value={draft.phones[0] || ''}
              onChange={(e) =>
                onDraftChange((prev) => ({
                  ...prev,
                  phones: [e.target.value, prev.phones[1] || ''],
                }))
              }
              className="w-full min-h-[50px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514]"
            />
          </div>

          <div>
            <label
              htmlFor="set-phone-2"
              className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
            >
              Second Phone
            </label>
            <input
              id="set-phone-2"
              type="text"
              value={draft.phones[1] || ''}
              onChange={(e) =>
                onDraftChange((prev) => ({
                  ...prev,
                  phones: [prev.phones[0] || '', e.target.value],
                }))
              }
              className="w-full min-h-[50px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="set-whatsapp"
              className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
            >
              WhatsApp Number (digits with country code)
            </label>
            <input
              id="set-whatsapp"
              type="text"
              inputMode="numeric"
              value={draft.whatsapp}
              onChange={(e) =>
                onDraftChange((prev) => ({
                  ...prev,
                  whatsapp: e.target.value.replace(/\D/g, ''),
                }))
              }
              placeholder="250786206852"
              className="w-full min-h-[50px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514] tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="set-hours"
              className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
            >
              Opening Hours
            </label>
            <input
              id="set-hours"
              type="text"
              value={draft.hours}
              onChange={(e) =>
                onDraftChange((prev) => ({ ...prev, hours: e.target.value }))
              }
              className="w-full min-h-[50px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="set-banner"
            className="block text-xs font-bold uppercase tracking-[0.14em] text-[#161514] mb-2"
          >
            Announcement Banner Text (Optional)
          </label>
          <input
            id="set-banner"
            type="text"
            maxLength={120}
            value={draft.banner}
            onChange={(e) =>
              onDraftChange((prev) => ({ ...prev, banner: e.target.value }))
            }
            placeholder="e.g. Christmas offer: 10% off full makeup"
            className="w-full min-h-[50px] px-4 border border-[#D9D5CF] rounded-[2px] text-base text-[#161514]"
          />
          <p className="mt-1 text-xs text-[#5D5A56]">
            Leave blank to hide the top gold announcement bar.
          </p>
        </div>
      </div>

      {/* Social Feed Switches & Refresh Now */}
      <div className="bg-white border border-[#D9D5CF] rounded-[2px] p-5 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-serif-display text-xl text-[#161514]">
              Live Instagram &amp; Social Feed
            </h3>
            <p className="mt-1 text-sm text-[#5D5A56]">
              Display the live 3×2 Instagram grid (via server <code className="text-xs">IG_ACCESS_TOKEN</code>) and embedded Reels inside &ldquo;Our work&rdquo;.
            </p>
          </div>
          <button
            type="button"
            disabled={syncingSocial}
            onClick={onRefreshSocialNow}
            className="min-h-[48px] px-5 border border-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-white text-[#0B0B0B] text-xs font-bold uppercase tracking-[0.14em] rounded-[2px] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <RefreshCw
              className={`w-4 h-4 ${syncingSocial ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{syncingSocial ? 'Refreshing...' : 'Refresh now'}</span>
          </button>
        </div>

        {socialSyncMessage && (
          <div className="p-3.5 bg-[#EFEEEC] border border-[#D9D5CF] rounded-[2px] text-sm text-[#161514]">
            {socialSyncMessage}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            role="switch"
            aria-checked={draft.instagramEnabled}
            onClick={() =>
              onDraftChange((prev) => ({
                ...prev,
                instagramEnabled: !prev.instagramEnabled,
              }))
            }
            className={`min-h-[56px] px-4 border rounded-[2px] flex items-center justify-between gap-3 text-left ${
              draft.instagramEnabled
                ? 'border-[#C9A15B] bg-[#C9A15B]/10'
                : 'border-[#D9D5CF] bg-white'
            }`}
          >
            <div>
              <p className="text-sm font-bold text-[#161514]">Instagram feed</p>
              <p className="text-xs text-[#5D5A56]">@prettymakeup_kigali</p>
            </div>
            <span
              className={`px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-[2px] ${
                draft.instagramEnabled
                  ? 'bg-[#0B0B0B] text-white'
                  : 'bg-[#EFEEEC] text-[#5D5A56]'
              }`}
            >
              {draft.instagramEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={draft.tiktokEnabled}
            onClick={() =>
              onDraftChange((prev) => ({
                ...prev,
                tiktokEnabled: !prev.tiktokEnabled,
              }))
            }
            className={`min-h-[56px] px-4 border rounded-[2px] flex items-center justify-between gap-3 text-left ${
              draft.tiktokEnabled
                ? 'border-[#C9A15B] bg-[#C9A15B]/10'
                : 'border-[#D9D5CF] bg-white'
            }`}
          >
            <div>
              <p className="text-sm font-bold text-[#161514]">TikTok feed</p>
              <p className="text-xs text-[#5D5A56]">@prettymakeup_kigali</p>
            </div>
            <span
              className={`px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-[2px] ${
                draft.tiktokEnabled
                  ? 'bg-[#0B0B0B] text-white'
                  : 'bg-[#EFEEEC] text-[#5D5A56]'
              }`}
            >
              {draft.tiktokEnabled ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* Save Settings CTA */}
      <button
        type="button"
        disabled={saving || heroProgress !== null}
        onClick={onSaveSettings}
        className="w-full min-h-[54px] px-6 bg-[#C9A15B] hover:bg-[#A7803B] text-[#0B0B0B] text-sm font-bold uppercase tracking-[0.14em] rounded-[2px] transition-colors disabled:opacity-60"
      >
        {saving ? 'Saving...' : 'Save & update website'}
      </button>
    </div>
  );
};
