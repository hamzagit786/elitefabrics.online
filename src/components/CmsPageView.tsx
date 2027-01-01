import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { CmsPage } from '../types/cms';
import { sanitizeRichHtml } from '../utils/htmlSanitizer';
import { parseInternalHref } from '../utils/routing';

interface CmsPageViewProps {
  page: CmsPage;
  onNavigate: (view: string, idOrSlug?: string) => void;
}

export const CmsPageView: React.FC<CmsPageViewProps> = ({ page, onNavigate }) => {
  const safeHtml = sanitizeRichHtml(page.contentHtml);

  const handleContentClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement).closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('#')) return;
    if (href.startsWith('/') || /^https?:\/\/(www\.)?elitefabrics\.online(\/|$)/i.test(href)) {
      const parsed = parseInternalHref(href);
      if (!parsed.isExternal) {
        e.preventDefault();
        onNavigate(parsed.view || 'home', parsed.slug || undefined);
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8">
      <div>
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0F1115] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Storefront
        </button>
      </div>

      <header className="space-y-3 border-b border-slate-200 pb-6">
        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C81E2B]">
          Elite Fabrics
        </span>
        <h1 className="text-3xl sm:text-5xl font-serif-heading font-bold text-[#0F1115] leading-tight">
          {page.title}
        </h1>
        {page.subtitle && (
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">{page.subtitle}</p>
        )}
      </header>

      {page.heroImage && (
        <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
          <img
            src={page.heroImage}
            alt={page.title}
            className="w-full aspect-[21/9] object-cover"
          />
        </div>
      )}

      <article
        onClick={handleContentClick}
        className="space-y-5 text-[#2B2723] text-base leading-[1.8] [&_h2]:text-2xl [&_h2]:font-serif-heading [&_h2]:font-bold [&_h2]:text-[#0F1115] [&_h2]:pt-3 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-[#0F1115] [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:border-[#C81E2B] [&_blockquote]:pl-4 [&_blockquote]:italic [&_a]:text-[#1E3A5F] [&_a]:underline [&_img]:rounded-xl [&_img]:border [&_img]:border-slate-200"
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    </div>
  );
};
