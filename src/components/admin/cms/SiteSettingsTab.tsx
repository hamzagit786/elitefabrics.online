import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, RotateCcw, Save } from 'lucide-react';
import { GeneralSiteSettings, MediaAsset } from '../../../types/cms';
import { DEFAULT_GENERAL_SETTINGS } from '../../../data/cmsDefaults';
import { saveGeneralSettings } from '../../../services/cmsService';
import { COMPRESSION_PRESETS } from '../../../utils/imageCompression';
import { MediaPickerModal } from './MediaPickerModal';

interface SiteSettingsTabProps {
  settings: GeneralSiteSettings;
  mediaItems: MediaAsset[];
  hasMoreMedia?: boolean;
  loadingMoreMedia?: boolean;
  onLoadMoreMedia?: () => void;
  onMediaAdded?: (asset: MediaAsset) => void;
  onNotify: (tone: 'success' | 'error', text: string) => void;
}

export const SiteSettingsTab: React.FC<SiteSettingsTabProps> = ({
  settings,
  mediaItems,
  hasMoreMedia = false,
  loadingMoreMedia = false,
  onLoadMoreMedia,
  onMediaAdded,
  onNotify,
}) => {
  const [form, setForm] = useState<GeneralSiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { id: _id, ownerUid: _owner, updatedAtMs: _ts, ...fields } = form;
      await saveGeneralSettings(fields);
      onNotify('success', 'Site branding, contact info, footer, and global SEO saved live!');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save site settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-serif-heading font-bold text-[#0F1115]">Site, Footer &amp; SEO Settings</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Manage your brand logo, header announcement bar, WhatsApp contact details, footer text, and global SEO defaults.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setForm({ ...DEFAULT_GENERAL_SETTINGS })}
            className="px-3 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-md inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-[#C81E2B] hover:bg-[#A61722] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider rounded-md inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save & Publish'}
          </button>
        </div>
      </div>

      {/* Branding & Logo */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0F1115] border-b border-slate-100 pb-2">1. Branding, Logo &amp; Announcement Bar</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Brand Name (Primary)</label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm((prev) => ({ ...prev, brandName: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Brand Highlight (Red)</label>
            <input
              type="text"
              value={form.brandHighlight}
              onChange={(e) => setForm((prev) => ({ ...prev, brandHighlight: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Subtitle</label>
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-3.5 bg-[#F8F9FB] border border-slate-200 rounded-lg">
          <img
            src={form.logoUrl || '/images/elite-fabrics-logo.png'}
            alt="Website Logo"
            className="w-16 h-16 rounded-full object-contain border border-slate-300 bg-black shrink-0"
          />
          <div className="flex-1 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Official Website Logo URL</label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={form.logoUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, logoUrl: e.target.value }))}
                className="flex-1 min-w-[200px] px-3 py-2 bg-white border border-slate-300 rounded-md text-xs"
              />
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="px-3 py-2 bg-[#0F1115] text-white text-xs font-semibold rounded-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" /> Pick / Upload
              </button>
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, logoUrl: '/images/elite-fabrics-logo.png' }))}
                className="px-3 py-2 bg-white border border-slate-300 text-xs font-semibold rounded-md cursor-pointer"
              >
                Use Original Logo
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Top Announcement Text</label>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) => setForm((prev) => ({ ...prev, announcementText: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Announcement Secondary Text</label>
            <input
              type="text"
              value={form.announcementHighlight}
              onChange={(e) => setForm((prev) => ({ ...prev, announcementHighlight: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
        </div>
      </div>

      {/* Contact Information */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0F1115] border-b border-slate-100 pb-2">2. Contact Page &amp; WhatsApp</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Official WhatsApp Number (Display)</label>
            <input
              type="text"
              value={form.contactWhatsApp}
              onChange={(e) => setForm((prev) => ({ ...prev, contactWhatsApp: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Direct Link (https://wa.me/...)</label>
            <input
              type="text"
              value={form.contactWhatsAppUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, contactWhatsAppUrl: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Promotion Banner Heading</label>
            <input
              type="text"
              value={form.contactHeading}
              onChange={(e) => setForm((prev) => ({ ...prev, contactHeading: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Promotion Banner Description</label>
            <textarea
              rows={2}
              value={form.contactDescription}
              onChange={(e) => setForm((prev) => ({ ...prev, contactDescription: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Response Hours Note</label>
            <input
              type="text"
              value={form.contactHours}
              onChange={(e) => setForm((prev) => ({ ...prev, contactHours: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
        </div>
      </div>

      {/* Footer & Global SEO */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0F1115] border-b border-slate-100 pb-2">3. Footer &amp; Default Global SEO</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Footer Brand Summary</label>
            <textarea
              rows={2}
              value={form.footerSummary}
              onChange={(e) => setForm((prev) => ({ ...prev, footerSummary: e.target.value }))}
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Footer Affiliate Disclosure</label>
              <input
                type="text"
                value={form.footerDisclaimer}
                onChange={(e) => setForm((prev) => ({ ...prev, footerDisclaimer: e.target.value }))}
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Copyright Line</label>
              <input
                type="text"
                value={form.copyrightText}
                onChange={(e) => setForm((prev) => ({ ...prev, copyrightText: e.target.value }))}
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Default Homepage SEO Title</label>
              <input
                type="text"
                value={form.defaultSeoTitle}
                onChange={(e) => setForm((prev) => ({ ...prev, defaultSeoTitle: e.target.value }))}
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Canonical Base URL</label>
              <input
                type="text"
                value={form.defaultCanonicalBase}
                onChange={(e) => setForm((prev) => ({ ...prev, defaultCanonicalBase: e.target.value }))}
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Default Meta Description</label>
              <textarea
                rows={2}
                value={form.defaultMetaDescription}
                onChange={(e) => setForm((prev) => ({ ...prev, defaultMetaDescription: e.target.value }))}
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      <MediaPickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(asset) => setForm((prev) => ({ ...prev, logoUrl: asset.url }))}
        mediaItems={mediaItems}
        defaultFolder="branding"
        maxCharsLimit={COMPRESSION_PRESETS.branding.maxChars}
        hasMore={hasMoreMedia}
        loadingMore={loadingMoreMedia}
        onLoadMore={onLoadMoreMedia}
        onMediaAdded={onMediaAdded}
        title="Select Website Logo (~90 KB max for Firestore)"
      />
    </form>
  );
};
