import React from 'react';
import { MessageCircle } from 'lucide-react';
import { CmsPage, GeneralSiteSettings, NavigationItem } from '../types/cms';
import { DEFAULT_GENERAL_SETTINGS } from '../data/cmsDefaults';
import { formatDynamicCopyright, parseInternalHref } from '../utils/routing';

interface FooterProps {
  onNavigate: (view: string, idOrSlug?: string) => void;
  siteSettings?: GeneralSiteSettings;
  navItems?: NavigationItem[];
  footerPages?: CmsPage[];
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  siteSettings,
  navItems,
  footerPages,
}) => {
  const brand = siteSettings || DEFAULT_GENERAL_SETTINGS;
  const BUILTIN_INFO_HREFS = new Set([
    '/about',
    '/contact',
    '/privacy-policy',
    '/affiliate-disclosure',
    '/terms',
    '/editorial-policy',
    '/advertising-policy',
    '/disclaimer',
    '/cookie-policy',
    '/sitemap',
  ]);
  const customFooterInfo = (navItems || []).filter(
    (i) => i.location === 'footer_info' && i.visible && !BUILTIN_INFO_HREFS.has((i.href || '').trim().replace(/\/+$/, '').toLowerCase())
  );
  const dynamicPages = (footerPages || []).filter((p) => p.published && p.showInFooter);

  const handleLink = (e: React.MouseEvent, view: string, slug?: string) => {
    e.preventDefault();
    onNavigate(view, slug);
  };

  return (
    <footer className="bg-[#0F1115] text-slate-200 border-t border-slate-800 mt-20">
      <div className="h-[2px] w-full bg-[#1E3A5F]" aria-hidden="true">
        <div className="h-full w-32 bg-[#C81E2B]" />
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand Summary & Direct WhatsApp Contact */}
          <div className="lg:col-span-4 space-y-3.5">
            <a
              href="/"
              onClick={(e) => handleLink(e, 'home')}
              className="inline-flex items-center gap-3 group"
              aria-label="Elite Fabrics home"
            >
              <img
                src={brand.logoUrl || '/images/elite-fabrics-logo.png'}
                alt={`${brand.brandName} ${brand.brandHighlight} logo`}
                width={48}
                height={48}
                className="w-12 h-12 rounded-full object-contain shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
              />
              <div className="leading-none">
                <h3 className="text-xl sm:text-2xl font-sans-display font-bold text-white tracking-[0.04em]">
                  {brand.brandName} {brand.brandHighlight && <span className="text-[#E0313F]">{brand.brandHighlight}</span>}
                </h3>
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-400 font-semibold mt-1">
                  {brand.subtitle}
                </p>
              </div>
            </a>
            <p className="text-sm text-slate-300 leading-relaxed">
              {brand.footerSummary}
            </p>
            <div className="pt-1 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Contact &amp; Brand Promotion
              </p>
              <a
                href={brand.contactWhatsAppUrl || 'https://wa.me/923257833708'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] bg-[#25D366] hover:bg-[#1EBE5D] text-[#052E16] text-xs font-bold rounded-md transition-colors w-full sm:w-auto"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp: {brand.contactWhatsApp || '03257833708'}</span>
              </a>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed pt-1">
              {brand.footerDisclaimer}
            </p>
          </div>

          {/* Store Departments */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Shop
            </h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <a href="/" onClick={(e) => handleLink(e, 'home')} className="hover:text-[#F87171] transition-colors">
                  Marketplace Home
                </a>
              </li>
              <li>
                <a href="/women" onClick={(e) => handleLink(e, 'women')} className="hover:text-[#F87171] transition-colors">
                  Women
                </a>
              </li>
              <li>
                <a href="/men" onClick={(e) => handleLink(e, 'men')} className="hover:text-[#F87171] transition-colors">
                  Men
                </a>
              </li>
              <li>
                <a href="/children" onClick={(e) => handleLink(e, 'children')} className="hover:text-[#F87171] transition-colors">
                  Children
                </a>
              </li>
              <li>
                <a
                  href="/collections/fabrics"
                  onClick={(e) => handleLink(e, 'collection', 'fabrics')}
                  className="hover:text-[#F87171] transition-colors"
                >
                  Fabrics
                </a>
              </li>
              <li>
                <a
                  href="/collections/summer-outfits"
                  onClick={(e) => handleLink(e, 'collection', 'summer-outfits')}
                  className="hover:text-[#F87171] transition-colors"
                >
                  Summer Outfits
                </a>
              </li>
              <li>
                <a
                  href="/collections/winter-outfits"
                  onClick={(e) => handleLink(e, 'collection', 'winter-outfits')}
                  className="hover:text-[#F87171] transition-colors"
                >
                  Winter Outfits
                </a>
              </li>
            </ul>
          </div>

          {/* Preserved Textile Library */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Fabric Guides &amp; Tools
            </h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <a
                  href="/fabric-guides"
                  onClick={(e) => handleLink(e, 'fabric-guides')}
                  className="hover:text-[#F87171] transition-colors"
                >
                  Fabric Guides Hub
                </a>
              </li>
              <li>
                <a href="/fabrics" onClick={(e) => handleLink(e, 'fabrics')} className="hover:text-[#F87171] transition-colors">
                  Fabric Library (38+ Types)
                </a>
              </li>
              <li>
                <a href="/comparisons" onClick={(e) => handleLink(e, 'comparisons')} className="hover:text-[#F87171] transition-colors">
                  Fabric Comparisons
                </a>
              </li>
              <li>
                <a href="/care" onClick={(e) => handleLink(e, 'care')} className="hover:text-[#F87171] transition-colors">
                  Fabric Care
                </a>
              </li>
              <li>
                <a href="/glossary" onClick={(e) => handleLink(e, 'glossary')} className="hover:text-[#F87171] transition-colors">
                  Textile Glossary
                </a>
              </li>
              <li>
                <a href="/pakistani" onClick={(e) => handleLink(e, 'pakistani')} className="hover:text-[#F87171] transition-colors">
                  Pakistani Fabrics Heritage
                </a>
              </li>
              <li>
                <a href="/tools" onClick={(e) => handleLink(e, 'tools')} className="hover:text-[#F87171] transition-colors">
                  GSM &amp; Yardage Calculators
                </a>
              </li>
              <li>
                <a href="/articles" onClick={(e) => handleLink(e, 'articles')} className="hover:text-[#F87171] transition-colors">
                  Textile Knowledge Articles
                </a>
              </li>
            </ul>
          </div>

          {/* Information & Legal */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Information &amp; Policies
            </h4>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-slate-300">
              <li>
                <a href="/about" onClick={(e) => handleLink(e, 'about')} className="hover:text-[#F87171] transition-colors">
                  About
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => handleLink(e, 'contact')} className="hover:text-[#F87171] transition-colors">
                  Contact
                </a>
              </li>
              <li>
                <a href="/privacy-policy" onClick={(e) => handleLink(e, 'privacy-policy')} className="hover:text-[#F87171] transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/affiliate-disclosure" onClick={(e) => handleLink(e, 'affiliate-disclosure')} className="hover:text-[#F87171] transition-colors">
                  Affiliate Disclosure
                </a>
              </li>
              <li>
                <a href="/terms" onClick={(e) => handleLink(e, 'terms')} className="hover:text-[#F87171] transition-colors">
                  Terms
                </a>
              </li>
              <li>
                <a href="/editorial-policy" onClick={(e) => handleLink(e, 'editorial-policy')} className="hover:text-[#F87171] transition-colors">
                  Editorial Policy
                </a>
              </li>
              <li>
                <a href="/advertising-policy" onClick={(e) => handleLink(e, 'advertising-policy')} className="hover:text-[#F87171] transition-colors">
                  Ad Policy
                </a>
              </li>
              <li>
                <a href="/disclaimer" onClick={(e) => handleLink(e, 'disclaimer')} className="hover:text-[#F87171] transition-colors">
                  Disclaimer
                </a>
              </li>
              <li>
                <a href="/cookie-policy" onClick={(e) => handleLink(e, 'cookie-policy')} className="hover:text-[#F87171] transition-colors">
                  Cookies
                </a>
              </li>
              <li>
                <a href="/sitemap" onClick={(e) => handleLink(e, 'sitemap')} className="hover:text-[#F87171] transition-colors">
                  Sitemap
                </a>
              </li>
              {customFooterInfo.length > 0 &&
                customFooterInfo.map((link) => {
                  const parsed = parseInternalHref(link.href, link.view || undefined, link.slug || undefined);
                  return (
                    <li key={link.id}>
                      <a
                        href={link.href}
                        onClick={(e) => {
                          if (!parsed.isExternal && !link.openInNewTab) {
                            handleLink(e, parsed.view || 'home', parsed.slug || undefined);
                          }
                        }}
                        target={link.openInNewTab ? '_blank' : undefined}
                        rel={link.openInNewTab ? 'noopener noreferrer' : undefined}
                        className="hover:text-[#F87171] transition-colors"
                      >
                        {link.label}
                      </a>
                    </li>
                  );
                })}
              {dynamicPages.map((pg) => (
                <li key={pg.id}>
                  <a
                    href={`/p/${pg.slug}`}
                    onClick={(e) => handleLink(e, 'page', pg.slug)}
                    className="hover:text-[#F87171] transition-colors"
                  >
                    {pg.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Row (no public admin/seller login link) */}
        <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>{formatDynamicCopyright(brand.copyrightText)}</p>
          <div className="flex items-center gap-4">
            <a
              href="/affiliate-disclosure"
              onClick={(e) => handleLink(e, 'affiliate-disclosure')}
              className="hover:text-white transition-colors"
            >
              Amazon Associates Disclosure
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/privacy-policy"
              onClick={(e) => handleLink(e, 'privacy-policy')}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
