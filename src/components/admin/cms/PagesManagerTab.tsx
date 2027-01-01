import React, { useState } from 'react';
import { Edit3, ExternalLink, Eye, EyeOff, FileText, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { CmsPage, CmsPageType, MediaAsset } from '../../../types/cms';
import { deleteCmsPage, saveCmsPage, toggleCmsPagePublish } from '../../../services/cmsService';
import { slugifyProductName } from '../../../utils/storeHelpers';
import { sanitizeRichHtml } from '../../../utils/htmlSanitizer';
import { COMPRESSION_PRESETS } from '../../../utils/imageCompression';
import { RichTextEditor } from './RichTextEditor';
import { MediaPickerModal } from './MediaPickerModal';

interface PagesManagerTabProps {
  pages: CmsPage[];
  mediaItems: MediaAsset[];
  hasMoreMedia?: boolean;
  loadingMoreMedia?: boolean;
  onLoadMoreMedia?: () => void;
  onMediaAdded?: (asset: MediaAsset) => void;
  onNotify: (tone: 'success' | 'error', text: string) => void;
}

interface PageForm {
  existingSlug?: string;
  title: string;
  slug: string;
  slugTouched: boolean;
  subtitle: string;
  heroImage: string;
  contentHtml: string;
  pageType: CmsPageType;
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  published: boolean;
  showInFooter: boolean;
}

function createEmptyPage(): PageForm {
  return {
    title: '',
    slug: '',
    slugTouched: false,
    subtitle: '',
    heroImage: '',
    contentHtml: '<h2>Page Overview</h2>\n<p>Add your page content here.</p>',
    pageType: 'custom',
    seoTitle: '',
    metaDescription: '',
    canonicalUrl: '',
    published: false,
    showInFooter: true,
  };
}

export const PagesManagerTab: React.FC<PagesManagerTabProps> = ({
  pages,
  mediaItems,
  hasMoreMedia = false,
  loadingMoreMedia = false,
  onLoadMoreMedia,
  onMediaAdded,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'editor'>('list');
  const [form, setForm] = useState<PageForm>(createEmptyPage);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const startNew = () => {
    setForm(createEmptyPage());
    setViewMode('editor');
  };

  const startEdit = (page: CmsPage) => {
    setForm({
      existingSlug: page.slug,
      title: page.title,
      slug: page.slug,
      slugTouched: true,
      subtitle: page.subtitle,
      heroImage: page.heroImage,
      contentHtml: page.contentHtml,
      pageType: page.pageType,
      seoTitle: page.seoTitle,
      metaDescription: page.metaDescription,
      canonicalUrl: page.canonicalUrl,
      published: page.published,
      showInFooter: page.showInFooter,
    });
    setViewMode('editor');
  };

  const handleSave = async (publishOverride?: boolean) => {
    const isPublishing = publishOverride !== undefined ? publishOverride : form.published;
    setSaving(true);
    try {
      const slug = form.existingSlug || slugifyProductName(form.slug || form.title);
      await saveCmsPage({
        slug,
        title: form.title,
        subtitle: form.subtitle,
        heroImage: form.heroImage,
        contentHtml: form.contentHtml,
        pageType: form.pageType,
        seoTitle: form.seoTitle || `${form.title.trim()} | Elite Fabrics`,
        metaDescription: form.metaDescription || form.subtitle.slice(0, 320),
        canonicalUrl: form.canonicalUrl.trim() || `https://elitefabrics.online/p/${slug}`,
        published: isPublishing,
        showInFooter: form.showInFooter,
        isUpdate: Boolean(form.existingSlug),
      });
      onNotify('success', isPublishing ? `Page published live at /p/${slug}!` : `Draft saved for "${form.title.trim()}".`);
      setViewMode('list');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save page.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (page: CmsPage) => {
    try {
      await toggleCmsPagePublish(page, !page.published);
      onNotify('success', !page.published ? `"${page.title}" is now live.` : `"${page.title}" saved as draft.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update page.');
    }
  };

  const handleDelete = async (page: CmsPage) => {
    try {
      await deleteCmsPage(page.id);
      setConfirmDeleteId(null);
      onNotify('success', `Deleted "${page.title}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete page.');
    }
  };

  if (viewMode === 'editor') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-serif-heading font-bold text-[#0F1115]">
              {form.existingSlug ? 'Edit Website Page' : 'Create Website Page'}
            </h2>
            <p className="text-xs text-slate-500">
              Published pages become live immediately at /p/{form.existingSlug || slugifyProductName(form.slug || form.title || 'page-slug')}.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className="px-3 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-md cursor-pointer"
            >
              Back to List
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Page Title *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title: val,
                    slug: prev.existingSlug || prev.slugTouched ? prev.slug : slugifyProductName(val),
                  }));
                }}
                placeholder="e.g. Sizing Guide or Shipping & Returns Info"
                className="w-full px-3.5 py-2.5 bg-[#F8F9FB] border border-slate-300 rounded-md text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Page Slug *
                </label>
                <input
                  type="text"
                  disabled={Boolean(form.existingSlug)}
                  value={form.slug}
                  onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value, slugTouched: true }))}
                  placeholder="sizing-guide"
                  className="w-full px-3 py-2 bg-[#F8F9FB] disabled:opacity-60 border border-slate-300 rounded-md text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Page Type
                </label>
                <select
                  value={form.pageType}
                  onChange={(e) => setForm((prev) => ({ ...prev, pageType: e.target.value as CmsPageType }))}
                  className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
                >
                  <option value="custom">Custom Page</option>
                  <option value="landing">Landing / Campaign</option>
                  <option value="info">Information Page</option>
                  <option value="policy">Policy / Legal</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Subtitle
              </label>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                placeholder="Short summary displayed under the page heading"
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Page Content
              </label>
              <RichTextEditor
                value={form.contentHtml}
                onChange={(html) => setForm((prev) => ({ ...prev, contentHtml: html }))}
                mediaItems={mediaItems}
                defaultFolder="articles"
                hasMoreMedia={hasMoreMedia}
                loadingMoreMedia={loadingMoreMedia}
                onLoadMoreMedia={onLoadMoreMedia}
                onMediaAdded={onMediaAdded}
              />
            </div>
          </div>

          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F1115]">Visibility</h3>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showInFooter}
                  onChange={(e) => setForm((prev) => ({ ...prev, showInFooter: e.target.checked }))}
                />
                <span>List in Footer Information links</span>
              </label>
              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave(true)}
                  className="w-full py-2.5 bg-[#C81E2B] hover:bg-[#A61722] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider rounded-md cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Publish Page'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave(false)}
                  className="w-full py-2.5 bg-[#0F1115] hover:bg-[#1E3A5F] disabled:opacity-60 text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  Save as Draft
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F1115]">Hero Banner Image</h3>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="text-xs font-semibold text-[#1E3A5F] hover:text-[#C81E2B] inline-flex items-center gap-1 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" /> Pick / Upload
                </button>
              </div>
              {form.heroImage && (
                <img src={form.heroImage} alt="Hero preview" className="w-full aspect-[16/9] object-cover rounded-lg border border-slate-200" />
              )}
              <input
                type="text"
                value={form.heroImage}
                onChange={(e) => setForm((prev) => ({ ...prev, heroImage: e.target.value }))}
                placeholder="https://... or /images/..."
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F1115]">SEO Metadata</h3>
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm((prev) => ({ ...prev, seoTitle: e.target.value }))}
                placeholder="SEO Title"
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
              <textarea
                rows={3}
                value={form.metaDescription}
                onChange={(e) => setForm((prev) => ({ ...prev, metaDescription: e.target.value }))}
                placeholder="Meta Description"
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
              <input
                type="text"
                value={form.canonicalUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, canonicalUrl: e.target.value }))}
                placeholder="Canonical URL"
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
            </div>
          </div>
        </div>

        <MediaPickerModal
          isOpen={pickerOpen}
          onClose={() => setPickerOpen(false)}
          onSelect={(asset) => setForm((prev) => ({ ...prev, heroImage: asset.url }))}
          mediaItems={mediaItems}
          defaultFolder="articles"
          maxCharsLimit={COMPRESSION_PRESETS.pages.maxChars}
          hasMore={hasMoreMedia}
          loadingMore={loadingMoreMedia}
          onLoadMore={onLoadMoreMedia}
          onMediaAdded={onMediaAdded}
          title="Select Page Hero Image"
        />

        {previewOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F]">Page Preview</span>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Close
                </button>
              </div>
              <h1 className="text-3xl font-serif-heading font-bold text-[#0F1115]">{form.title || 'Untitled Page'}</h1>
              {form.subtitle && <p className="text-base text-slate-600">{form.subtitle}</p>}
              {form.heroImage && <img src={form.heroImage} alt="" className="w-full rounded-xl aspect-[21/9] object-cover" />}
              <div
                className="space-y-4 text-sm sm:text-base text-[#2B2723] leading-relaxed [&_h2]:text-2xl [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-6"
                dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(form.contentHtml) }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-serif-heading font-bold text-[#0F1115]">Website Pages CMS</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Create and manage custom storefront, landing, information, and policy pages live at /p/your-slug.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="px-4 py-2.5 bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-bold uppercase tracking-wider rounded-md inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> New Page
        </button>
      </div>

      {pages.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
          <FileText className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-[#0F1115]">No custom CMS pages created yet</p>
          <p className="text-xs text-slate-500">All built-in pages remain active. Create new pages here without deploying code.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
          {pages.map((page) => (
            <div key={page.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-[#0F1115] truncate">{page.title}</p>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      page.published ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {page.published ? 'Published' : 'Draft'}
                  </span>
                  <span className="text-[10px] uppercase font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {page.pageType}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  /p/{page.slug} {page.showInFooter ? '· Shown in Footer' : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {page.published && (
                  <a
                    href={`/p/${page.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 text-xs font-semibold border border-slate-200 rounded-md hover:bg-slate-50 inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> View
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleToggle(page)}
                  className="px-2.5 py-1.5 text-xs font-semibold border border-slate-200 rounded-md hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                >
                  {page.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{page.published ? 'Unpublish' : 'Publish'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(page)}
                  className="px-2.5 py-1.5 text-xs font-semibold bg-[#0F1115] text-white rounded-md inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                {confirmDeleteId === page.id ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(page)}
                    className="px-2.5 py-1.5 text-xs font-bold bg-[#C81E2B] text-white rounded-md cursor-pointer"
                  >
                    Confirm
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(page.id)}
                    className="p-1.5 text-slate-500 hover:text-[#C81E2B] rounded-md cursor-pointer"
                    aria-label="Delete page"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
