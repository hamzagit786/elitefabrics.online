import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ARTICLES as STATIC_ARTICLES } from '../../../data/articles';
import { ARTICLE_CATEGORY_OPTIONS } from '../../../data/cmsDefaults';
import { CmsArticle, MediaAsset } from '../../../types/cms';
import { deleteCmsArticle, saveCmsArticle, toggleCmsArticlePublish } from '../../../services/cmsService';
import { sanitizeListTags, slugifyProductName } from '../../../utils/storeHelpers';
import { estimateReadTime, sanitizeRichHtml } from '../../../utils/htmlSanitizer';
import { COMPRESSION_PRESETS } from '../../../utils/imageCompression';
import { RichTextEditor } from './RichTextEditor';
import { MediaPickerModal } from './MediaPickerModal';

interface ArticlesManagerTabProps {
  articles: CmsArticle[];
  mediaItems: MediaAsset[];
  hasMoreMedia?: boolean;
  loadingMoreMedia?: boolean;
  onLoadMoreMedia?: () => void;
  onMediaAdded?: (asset: MediaAsset) => void;
  onNotify: (tone: 'success' | 'error', text: string) => void;
}

interface ArticleForm {
  id?: string;
  title: string;
  slug: string;
  slugTouched: boolean;
  subtitle: string;
  excerpt: string;
  featuredImage: string;
  imageAlt: string;
  imageCaption: string;
  contentHtml: string;
  category: string;
  tagsInput: string;
  authorName: string;
  authorRole: string;
  authorAvatar: string;
  readTime: string;
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  published: boolean;
  featured: boolean;
  publishDate: string;
}

function createEmptyArticle(): ArticleForm {
  return {
    title: '',
    slug: '',
    slugTouched: false,
    subtitle: '',
    excerpt: '',
    featuredImage: '',
    imageAlt: '',
    imageCaption: '',
    contentHtml: '<h2>Introduction</h2>\n<p>Start writing your article here...</p>',
    category: 'Fashion Fabrics',
    tagsInput: '',
    authorName: 'Elite Fabrics Editorial Team',
    authorRole: 'Textile Editorial Desk',
    authorAvatar: '/images/elite-fabrics-logo.png',
    readTime: '',
    seoTitle: '',
    metaDescription: '',
    canonicalUrl: '',
    published: false,
    featured: false,
    publishDate: new Date().toISOString().slice(0, 10),
  };
}

export const ArticlesManagerTab: React.FC<ArticlesManagerTabProps> = ({
  articles,
  mediaItems,
  hasMoreMedia = false,
  loadingMoreMedia = false,
  onLoadMoreMedia,
  onMediaAdded,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'editor'>('list');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<ArticleForm>(createEmptyArticle);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [importSlug, setImportSlug] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      if (statusFilter === 'published' && !a.published) return false;
      if (statusFilter === 'draft' && a.published) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [articles, statusFilter, search]);

  const startNew = () => {
    setForm(createEmptyArticle());
    setViewMode('editor');
  };

  const startEdit = (art: CmsArticle) => {
    setForm({
      id: art.id,
      title: art.title,
      slug: art.slug,
      slugTouched: true,
      subtitle: art.subtitle,
      excerpt: art.excerpt,
      featuredImage: art.featuredImage,
      imageAlt: art.imageAlt,
      imageCaption: art.imageCaption,
      contentHtml: art.contentHtml,
      category: art.category,
      tagsInput: art.tags.join(', '),
      authorName: art.authorName,
      authorRole: art.authorRole,
      authorAvatar: art.authorAvatar,
      readTime: art.readTime,
      seoTitle: art.seoTitle,
      metaDescription: art.metaDescription,
      canonicalUrl: art.canonicalUrl,
      published: art.published,
      featured: art.featured,
      publishDate: art.publishDate || new Date().toISOString().slice(0, 10),
    });
    setViewMode('editor');
  };

  const handleImportStatic = () => {
    const target = STATIC_ARTICLES.find((a) => a.slug === importSlug);
    if (!target) return;
    setForm({
      title: target.title,
      slug: target.slug,
      slugTouched: true,
      subtitle: target.subtitle || '',
      excerpt: target.excerpt,
      featuredImage: target.featuredImage,
      imageAlt: target.imageAlt,
      imageCaption: target.imageCaption,
      contentHtml: target.contentHtml,
      category: target.category,
      tagsInput: target.tags.join(', '),
      authorName: target.author.name,
      authorRole: target.author.role,
      authorAvatar: target.author.avatar,
      readTime: target.readTime,
      seoTitle: target.seoTitle || '',
      metaDescription: target.metaDescription || target.excerpt,
      canonicalUrl: `https://elitefabrics.online/articles/${target.slug}`,
      published: false,
      featured: false,
      publishDate: target.publishDate,
    });
    setImportSlug('');
    setViewMode('editor');
    onNotify('success', `Loaded "${target.title}" into editor as draft. Save & Publish to override the live page.`);
  };

  const handleSave = async (publishOverride?: boolean) => {
    const isPublishing = publishOverride !== undefined ? publishOverride : form.published;
    setSaving(true);
    try {
      const slug = slugifyProductName(form.slug || form.title);
      await saveCmsArticle({
        id: form.id,
        title: form.title,
        slug,
        subtitle: form.subtitle,
        excerpt: form.excerpt || form.metaDescription,
        featuredImage: form.featuredImage,
        imageAlt: form.imageAlt || form.title,
        imageCaption: form.imageCaption,
        contentHtml: form.contentHtml,
        category: form.category,
        tags: sanitizeListTags(form.tagsInput, 20, 60),
        authorName: form.authorName,
        authorRole: form.authorRole,
        authorAvatar: form.authorAvatar,
        readTime: form.readTime.trim() || estimateReadTime(form.contentHtml),
        seoTitle: form.seoTitle || `${form.title.trim()} | Elite Fabrics`,
        metaDescription: form.metaDescription || form.excerpt.slice(0, 320),
        canonicalUrl: form.canonicalUrl.trim() || `https://elitefabrics.online/articles/${slug}`,
        published: isPublishing,
        featured: form.featured,
        publishDate: form.publishDate,
        updatedDate: new Date().toISOString().slice(0, 10),
      });
      onNotify(
        'success',
        isPublishing
          ? `Article published live at /articles/${slug}!`
          : `Draft saved for "${form.title.trim()}".`
      );
      setViewMode('list');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not save article.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (art: CmsArticle) => {
    try {
      await toggleCmsArticlePublish(art, !art.published);
      onNotify('success', !art.published ? `"${art.title}" is now live.` : `"${art.title}" moved to drafts.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleDelete = async (art: CmsArticle) => {
    try {
      await deleteCmsArticle(art.id);
      setConfirmDeleteId(null);
      onNotify('success', `Deleted "${art.title}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete article.');
    }
  };

  if (viewMode === 'editor') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-serif-heading font-bold text-[#0F1115]">
              {form.id ? 'Edit CMS Article' : 'Create New Article'}
            </h2>
            <p className="text-xs text-slate-500">
              Published articles appear immediately on /articles without any GitHub deployment.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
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
          {/* Main Content */}
          <div className="lg:col-span-8 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Article Title *
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug: prev.slugTouched ? prev.slug : slugifyProductName(nextTitle),
                    }));
                  }}
                  placeholder="e.g. Complete Guide to Breathable Summer Linen"
                  className="w-full px-3.5 py-2.5 bg-[#F8F9FB] border border-slate-300 rounded-md text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value, slugTouched: true }))}
                    placeholder="breathable-summer-linen-guide"
                    className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs font-mono"
                  />
                  <span className="text-[11px] text-slate-400">Live URL: /articles/{slugifyProductName(form.slug || form.title || 'your-slug')}</span>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                    className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
                  >
                    {ARTICLE_CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Subtitle (Optional)
                </label>
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="Supporting editorial deck line"
                  className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Excerpt / Direct Summary
                </label>
                <textarea
                  rows={2}
                  value={form.excerpt}
                  onChange={(e) => setForm((prev) => ({ ...prev, excerpt: e.target.value }))}
                  placeholder="Concise 1–2 sentence summary shown on article cards and the direct answer box..."
                  className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Article Content (Rich Text / HTML)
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
          </div>

          {/* Right Sidebar: Publish, Image, Meta, SEO */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F1115]">Publishing</h3>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
                />
                <span>Mark as Featured Article</span>
              </label>
              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave(true)}
                  className="w-full py-2.5 bg-[#C81E2B] hover:bg-[#A61722] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider rounded-md cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Publish Live'}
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
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F1115]">Featured Image</h3>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="text-xs font-semibold text-[#1E3A5F] hover:text-[#C81E2B] inline-flex items-center gap-1 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" /> Pick / Upload
                </button>
              </div>
              {form.featuredImage && (
                <img
                  src={form.featuredImage}
                  alt={form.imageAlt || 'Preview'}
                  className="w-full aspect-[16/9] object-cover rounded-lg border border-slate-200"
                />
              )}
              <input
                type="text"
                value={form.featuredImage}
                onChange={(e) => setForm((prev) => ({ ...prev, featuredImage: e.target.value }))}
                placeholder="https://... or /images/..."
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
              <input
                type="text"
                value={form.imageAlt}
                onChange={(e) => setForm((prev) => ({ ...prev, imageAlt: e.target.value }))}
                placeholder="Image Alt text"
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
              <input
                type="text"
                value={form.imageCaption}
                onChange={(e) => setForm((prev) => ({ ...prev, imageCaption: e.target.value }))}
                placeholder="Image caption (optional)"
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F1115]">Author, Tags &amp; Date</h3>
              <input
                type="text"
                value={form.authorName}
                onChange={(e) => setForm((prev) => ({ ...prev, authorName: e.target.value }))}
                placeholder="Author name"
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
              <input
                type="text"
                value={form.authorRole}
                onChange={(e) => setForm((prev) => ({ ...prev, authorRole: e.target.value }))}
                placeholder="Author role"
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
              <input
                type="text"
                value={form.tagsInput}
                onChange={(e) => setForm((prev) => ({ ...prev, tagsInput: e.target.value }))}
                placeholder="Tags (comma-separated: linen, summer, care)"
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={form.publishDate}
                  onChange={(e) => setForm((prev) => ({ ...prev, publishDate: e.target.value }))}
                  className="px-2.5 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
                />
                <input
                  type="text"
                  value={form.readTime}
                  onChange={(e) => setForm((prev) => ({ ...prev, readTime: e.target.value }))}
                  placeholder="Auto read time"
                  className="px-2.5 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F1115]">SEO &amp; Canonical</h3>
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm((prev) => ({ ...prev, seoTitle: e.target.value }))}
                placeholder="SEO Title (optional)"
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
              <textarea
                rows={3}
                value={form.metaDescription}
                onChange={(e) => setForm((prev) => ({ ...prev, metaDescription: e.target.value }))}
                placeholder="Meta Description (max 320 chars)"
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
              <input
                type="text"
                value={form.canonicalUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, canonicalUrl: e.target.value }))}
                placeholder="Canonical URL (auto-filled if empty)"
                className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
            </div>
          </div>
        </div>

        <MediaPickerModal
          isOpen={pickerOpen}
          onClose={() => setPickerOpen(false)}
          onSelect={(asset) =>
            setForm((prev) => ({
              ...prev,
              featuredImage: asset.url,
              imageAlt: prev.imageAlt || asset.alt,
            }))
          }
          mediaItems={mediaItems}
          defaultFolder="articles"
          maxCharsLimit={COMPRESSION_PRESETS.articles.maxChars}
          hasMore={hasMoreMedia}
          loadingMore={loadingMoreMedia}
          onLoadMore={onLoadMoreMedia}
          onMediaAdded={onMediaAdded}
          title="Select Featured Article Image"
        />

        {previewOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F]">Live Draft Preview</span>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="text-xs font-bold text-slate-600 hover:text-[#0F1115] cursor-pointer"
                >
                  Close Preview
                </button>
              </div>
              <span className="inline-block px-2.5 py-0.5 text-[11px] font-bold uppercase bg-slate-100 rounded">
                {form.category}
              </span>
              <h1 className="text-3xl font-serif-heading font-bold text-[#0F1115]">{form.title || 'Untitled Article'}</h1>
              {form.subtitle && <p className="text-base text-slate-600">{form.subtitle}</p>}
              {form.featuredImage && (
                <img src={form.featuredImage} alt={form.imageAlt} className="w-full rounded-xl aspect-[16/9] object-cover" />
              )}
              <div
                className="space-y-4 text-sm sm:text-base text-[#2B2723] leading-relaxed [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-5 [&_h3]:text-lg [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6"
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
          <h2 className="text-xl font-serif-heading font-bold text-[#0F1115]">Articles CMS</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Create, edit, draft, and publish articles directly to Firestore. Existing {STATIC_ARTICLES.length} static guides remain live and can be imported here to edit anytime.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="px-4 py-2.5 bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-bold uppercase tracking-wider rounded-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" /> New Article
        </button>
      </div>

      {/* Import Existing Static Article tool */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#1E3A5F] whitespace-nowrap">
          <Download className="w-4 h-4" /> Edit Existing Archive Article:
        </div>
        <select
          value={importSlug}
          onChange={(e) => setImportSlug(e.target.value)}
          className="flex-1 px-3 py-2 text-xs bg-[#F8F9FB] border border-slate-300 rounded-md"
        >
          <option value="">Choose one of {STATIC_ARTICLES.length} existing articles to import into CMS...</option>
          {STATIC_ARTICLES.map((a) => (
            <option key={a.slug} value={a.slug}>
              {a.title} ({a.category})
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!importSlug}
          onClick={handleImportStatic}
          className="px-4 py-2 bg-[#0F1115] hover:bg-[#1E3A5F] disabled:opacity-40 text-white text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap"
        >
          Load into Editor
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {(['all', 'published', 'draft'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                statusFilter === st ? 'bg-[#0F1115] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st} ({st === 'all' ? articles.length : articles.filter((a) => (st === 'published' ? a.published : !a.published)).length})
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search CMS articles..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F8F9FB] border border-slate-300 rounded-md"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-[#0F1115]">No CMS articles in Firestore yet</p>
          <p className="text-xs text-slate-500">
            Click &ldquo;New Article&rdquo; to publish straight to Firestore, or import any of the {STATIC_ARTICLES.length} existing articles above to customize them.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
          {filtered.map((art) => (
            <div key={art.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                {art.featuredImage ? (
                  <img
                    src={art.featuredImage}
                    alt={art.imageAlt || art.title}
                    className="w-16 h-12 rounded-md object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-12 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4 text-slate-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-[#0F1115] truncate">{art.title}</p>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        art.published ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {art.published ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    /articles/{art.slug} · {art.category} · Updated {art.updatedDate || art.publishDate}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {art.published && (
                  <a
                    href={`/articles/${art.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 text-xs font-semibold border border-slate-200 rounded-md hover:bg-slate-50 inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> View
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleTogglePublish(art)}
                  className="px-2.5 py-1.5 text-xs font-semibold border border-slate-200 rounded-md hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                >
                  {art.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{art.published ? 'Unpublish' : 'Publish'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(art)}
                  className="px-2.5 py-1.5 text-xs font-semibold bg-[#0F1115] text-white rounded-md inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                {confirmDeleteId === art.id ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(art)}
                    className="px-2.5 py-1.5 text-xs font-bold bg-[#C81E2B] text-white rounded-md cursor-pointer"
                  >
                    Confirm
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(art.id)}
                    className="p-1.5 text-slate-500 hover:text-[#C81E2B] rounded-md cursor-pointer"
                    aria-label="Delete article"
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
