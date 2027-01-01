import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, RotateCcw, Save } from 'lucide-react';
import { HomepageSettings, MediaAsset } from '../../../types/cms';
import { DEFAULT_HOMEPAGE_SETTINGS } from '../../../data/cmsDefaults';
import { saveHomepageSettings } from '../../../services/cmsService';
import {
  COMPRESSION_PRESETS,
  estimateUtf8Bytes,
  formatByteSize,
  MAX_FIRESTORE_DOC_ESTIMATE_BYTES,
} from '../../../utils/imageCompression';
import { MediaPickerModal } from './MediaPickerModal';

interface HomepageEditorTabProps {
  homepage: HomepageSettings;
  mediaItems: MediaAsset[];
  hasMoreMedia?: boolean;
  loadingMoreMedia?: boolean;
  onLoadMoreMedia?: () => void;
  onMediaAdded?: (asset: MediaAsset) => void;
  onNotify: (tone: 'success' | 'error', text: string) => void;
}

type ImageFieldKey = 'heroImageUrl' | 'summerImageUrl' | 'winterImageUrl' | 'fabricsImageUrl' | 'guidesImageUrl';

export const HomepageEditorTab: React.FC<HomepageEditorTabProps> = ({
  homepage,
  mediaItems,
  hasMoreMedia = false,
  loadingMoreMedia = false,
  onLoadMoreMedia,
  onMediaAdded,
  onNotify,
}) => {
  const [form, setForm] = useState<HomepageSettings>(homepage);
  const [saving, setSaving] = useState(false);
  const [activeImageField, setActiveImageField] = useState<ImageFieldKey | null>(null);

  const estimatedBytes = estimateUtf8Bytes(form);
  const budgetPct = Math.min(100, Math.round((estimatedBytes / MAX_FIRESTORE_DOC_ESTIMATE_BYTES) * 100));

  useEffect(() => {
    setForm(homepage);
  }, [homepage]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { id: _id, ownerUid: _owner, updatedAtMs: _ts, ...fields } = form;
      await saveHomepageSettings(fields);
      onNotify('success', 'Homepage banners, text, and section visibility published live!');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save homepage settings.');
    } finally {
      setSaving(false);
    }
  };

  const resetDefaults = () => {
    setForm({ ...DEFAULT_HOMEPAGE_SETTINGS });
  };

  const renderImageField = (label: string, key: ImageFieldKey, helper: string) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-700">{label}</label>
        <button
          type="button"
          onClick={() => setActiveImageField(key)}
          className="text-[11px] font-semibold text-[#1E3A5F] hover:text-[#C81E2B] inline-flex items-center gap-1 cursor-pointer"
        >
          <ImageIcon className="w-3.5 h-3.5" /> Pick / Upload
        </button>
      </div>
      <div className="flex gap-2 items-center">
        <input
          type="text"
          value={form[key]}
          onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
          placeholder="Leave blank to keep default built-in photography"
          className="flex-1 px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
        />
        {form[key] && (
          <img src={form[key]} alt="" className="w-12 h-9 rounded object-cover border border-slate-200 shrink-0" />
        )}
      </div>
      <p className="text-[10px] text-slate-400">{helper}</p>
    </div>
  );

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-serif-heading font-bold text-[#0F1115]">Homepage Editor</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Update hero banners, headings, seasonal collection cards, Fabric Guides callout, and section visibility live.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={resetDefaults}
            className="px-3 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-md inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-[#C81E2B] hover:bg-[#A61722] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider rounded-md inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? 'Publishing...' : 'Publish Homepage'}
          </button>
        </div>
      </div>

      <div className="bg-[#F8F9FB] border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          All 5 homepage banner slots share one Firestore document (max ~97 KB compressed per banner). Leave blank to keep fast built-in static photography, or paste a free HTTPS URL for zero Firestore read cost.
        </span>
        <span className={`font-semibold whitespace-nowrap font-tabular ${budgetPct > 85 ? 'text-[#C81E2B]' : 'text-[#0F1115]'}`}>
          Doc size: {formatByteSize(estimatedBytes)} / {formatByteSize(MAX_FIRESTORE_DOC_ESTIMATE_BYTES)} ({budgetPct}%)
        </span>
      </div>

      {/* Hero Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0F1115] border-b border-slate-100 pb-2">1. Main Hero Banner</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Eyebrow Label</label>
            <input
              type="text"
              value={form.heroEyebrow}
              onChange={(e) => setForm((prev) => ({ ...prev, heroEyebrow: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Main Headline</label>
            <input
              type="text"
              value={form.heroTitle}
              onChange={(e) => setForm((prev) => ({ ...prev, heroTitle: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Hero Subtitle</label>
            <input
              type="text"
              value={form.heroSubtitle}
              onChange={(e) => setForm((prev) => ({ ...prev, heroSubtitle: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Primary Button Label</label>
            <input
              type="text"
              value={form.heroPrimaryCtaText}
              onChange={(e) => setForm((prev) => ({ ...prev, heroPrimaryCtaText: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Secondary Button Label</label>
            <input
              type="text"
              value={form.heroSecondaryCtaText}
              onChange={(e) => setForm((prev) => ({ ...prev, heroSecondaryCtaText: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div className="md:col-span-2">
            {renderImageField('Hero Background Banner Image', 'heroImageUrl', 'Optional custom banner stored in Firebase Storage or HTTPS URL.')}
          </div>
        </div>
      </div>

      {/* Departments & Featured Headings */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0F1115] border-b border-slate-100 pb-2">2. Section Headings &amp; Visibility</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            value={form.categoriesEyebrow}
            onChange={(e) => setForm((prev) => ({ ...prev, categoriesEyebrow: e.target.value }))}
            placeholder="Categories eyebrow"
            className="px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
          />
          <input
            type="text"
            value={form.categoriesTitle}
            onChange={(e) => setForm((prev) => ({ ...prev, categoriesTitle: e.target.value }))}
            placeholder="Categories title"
            className="px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
          />
          <input
            type="text"
            value={form.categoriesSubtitle}
            onChange={(e) => setForm((prev) => ({ ...prev, categoriesSubtitle: e.target.value }))}
            placeholder="Categories subtitle"
            className="px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
          />
          <input
            type="text"
            value={form.featuredEyebrow}
            onChange={(e) => setForm((prev) => ({ ...prev, featuredEyebrow: e.target.value }))}
            placeholder="Featured eyebrow"
            className="px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
          />
          <input
            type="text"
            value={form.featuredTitle}
            onChange={(e) => setForm((prev) => ({ ...prev, featuredTitle: e.target.value }))}
            placeholder="Featured title"
            className="px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs md:col-span-2"
          />
        </div>

        <div className="flex flex-wrap gap-5 pt-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showLatestArrivals}
              onChange={(e) => setForm((prev) => ({ ...prev, showLatestArrivals: e.target.checked }))}
            />
            Show Latest Arrivals Section
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showPopularOutfits}
              onChange={(e) => setForm((prev) => ({ ...prev, showPopularOutfits: e.target.checked }))}
            />
            Show Popular Outfits Section
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showGuidesHub}
              onChange={(e) => setForm((prev) => ({ ...prev, showGuidesHub: e.target.checked }))}
            />
            Show Fabric Guides Hub Banner
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showAffiliateStrip}
              onChange={(e) => setForm((prev) => ({ ...prev, showAffiliateStrip: e.target.checked }))}
            />
            Show Affiliate Disclosure Strip
          </label>
        </div>
      </div>

      {/* Collections Cards */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0F1115] border-b border-slate-100 pb-2">3. Seasonal Collection Banners</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-2.5 p-3 bg-[#F8F9FB] rounded-lg border border-slate-200">
            <p className="text-xs font-bold uppercase text-[#1E3A5F]">Summer Card</p>
            <input
              type="text"
              value={form.summerTitle}
              onChange={(e) => setForm((prev) => ({ ...prev, summerTitle: e.target.value }))}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
            />
            <input
              type="text"
              value={form.summerSubtitle}
              onChange={(e) => setForm((prev) => ({ ...prev, summerSubtitle: e.target.value }))}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
            />
            {renderImageField('Summer Image', 'summerImageUrl', 'Optional override')}
          </div>
          <div className="space-y-2.5 p-3 bg-[#F8F9FB] rounded-lg border border-slate-200">
            <p className="text-xs font-bold uppercase text-[#C81E2B]">Winter Card</p>
            <input
              type="text"
              value={form.winterTitle}
              onChange={(e) => setForm((prev) => ({ ...prev, winterTitle: e.target.value }))}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
            />
            <input
              type="text"
              value={form.winterSubtitle}
              onChange={(e) => setForm((prev) => ({ ...prev, winterSubtitle: e.target.value }))}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
            />
            {renderImageField('Winter Image', 'winterImageUrl', 'Optional override')}
          </div>
          <div className="space-y-2.5 p-3 bg-[#F8F9FB] rounded-lg border border-slate-200">
            <p className="text-xs font-bold uppercase text-[#0F1115]">Fabrics Card</p>
            <input
              type="text"
              value={form.fabricsTitle}
              onChange={(e) => setForm((prev) => ({ ...prev, fabricsTitle: e.target.value }))}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
            />
            <input
              type="text"
              value={form.fabricsSubtitle}
              onChange={(e) => setForm((prev) => ({ ...prev, fabricsSubtitle: e.target.value }))}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
            />
            {renderImageField('Fabrics Image', 'fabricsImageUrl', 'Optional override')}
          </div>
        </div>
      </div>

      {/* Guides Hub & Disclosure */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0F1115] border-b border-slate-100 pb-2">4. Fabric Guides Hub &amp; Affiliate Disclosure Strip</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            value={form.guidesEyebrow}
            onChange={(e) => setForm((prev) => ({ ...prev, guidesEyebrow: e.target.value }))}
            placeholder="Guides eyebrow"
            className="px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
          />
          <input
            type="text"
            value={form.guidesTitle}
            onChange={(e) => setForm((prev) => ({ ...prev, guidesTitle: e.target.value }))}
            placeholder="Guides title"
            className="px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
          />
          <textarea
            rows={2}
            value={form.guidesDescription}
            onChange={(e) => setForm((prev) => ({ ...prev, guidesDescription: e.target.value }))}
            className="md:col-span-2 px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
          />
          <div className="md:col-span-2">
            {renderImageField('Guides Hub Side Image', 'guidesImageUrl', 'Optional override')}
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Affiliate Disclosure Strip Text</label>
            <input
              type="text"
              value={form.affiliateStripText}
              onChange={(e) => setForm((prev) => ({ ...prev, affiliateStripText: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
        </div>
      </div>

      <MediaPickerModal
        isOpen={activeImageField !== null}
        onClose={() => setActiveImageField(null)}
        onSelect={(asset) => {
          if (activeImageField) {
            setForm((prev) => ({ ...prev, [activeImageField]: asset.url }));
          }
        }}
        mediaItems={mediaItems}
        defaultFolder="banners"
        maxCharsLimit={COMPRESSION_PRESETS.banners.maxChars}
        hasMore={hasMoreMedia}
        loadingMore={loadingMoreMedia}
        onLoadMore={onLoadMoreMedia}
        onMediaAdded={onMediaAdded}
        title="Select Homepage Banner Image (~97 KB max for Firestore)"
      />
    </form>
  );
};
