import React, { useState } from 'react';
import { Search, Bookmark, Menu, X } from 'lucide-react';
import { GeneralSiteSettings, NavigationItem } from '../types/cms';
import { DEFAULT_GENERAL_SETTINGS } from '../data/cmsDefaults';

interface HeaderProps {
  currentView: string;
  onNavigate: (view: string, idOrSlug?: string) => void;
  onOpenSearch: () => void;
  savedCount: number;
  onOpenSaved: () => void;
  siteSettings?: GeneralSiteSettings;
  navItems?: NavigationItem[];
}

const FABRIC_GUIDE_VIEWS = new Set([
  'fabric-guides',
  'fabrics',
  'fabric',
  'blog',
  'articles',
  'article',
  'comparisons',
  'comparison',
  'pakistani',
  'care',
  'glossary',
  'tools',
  'beginner',
  'timeline',
  'sustainable',
  'industry',
  'textile-industry',
  'trending',
  'resources',
]);

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onNavigate,
  onOpenSearch,
  savedCount,
  onOpenSaved,
  siteSettings,
  navItems,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const brand = siteSettings || DEFAULT_GENERAL_SETTINGS;

  const customHeaderLinks = (navItems || []).filter((i) => i.location === 'header' && i.visible);
  const navLinks =
    customHeaderLinks.length > 0
      ? customHeaderLinks.map((i) => ({
          label: i.label,
          view: i.view || i.href.replace(/^\//, '').split('/')[0] || 'home',
          slug: i.slug || '',
          href: i.href,
          openInNewTab: i.openInNewTab,
        }))
      : [
          { label: 'Women', view: 'women', slug: '', href: '/women', openInNewTab: false },
          { label: 'Men', view: 'men', slug: '', href: '/men', openInNewTab: false },
          { label: 'Children', view: 'children', slug: '', href: '/children', openInNewTab: false },
          { label: 'Collections', view: 'collections-anchor', slug: '', href: '/#fashion-collections', openInNewTab: false },
          { label: 'Fabric Guides', view: 'fabric-guides', slug: '', href: '/fabric-guides', openInNewTab: false },
        ];

  const handleNavClick = (view: string, slug?: string, href?: string, openInNewTab?: boolean) => {
    if (openInNewTab && href && /^https?:\/\//i.test(href)) {
      window.open(href, '_blank', 'noopener,noreferrer');
      setMobileMenuOpen(false);
      return;
    }
    if (href && /^https?:\/\//i.test(href) && !href.startsWith('https://elitefabrics.online')) {
      window.location.href = href;
      return;
    }
    if (view === 'collections-anchor') {
      if (currentView !== 'home') {
        onNavigate('home');
        setTimeout(() => {
          document.getElementById('fashion-collections')?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        document.getElementById('fashion-collections')?.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (href && href.startsWith('/p/')) {
      onNavigate('page', href.replace(/^\/p\//, '').split('/')[0]);
    } else {
      onNavigate(view, slug || undefined);
    }
    setMobileMenuOpen(false);
  };

  const isLinkActive = (view: string) => {
    if (view === 'fabric-guides') {
      return FABRIC_GUIDE_VIEWS.has(currentView);
    }
    if (view === 'collections-anchor') {
      return currentView === 'collection';
    }
    return currentView === view;
  };

  return (
    <>
      {/* Non-sticky Announcement Strip so mobile sticky chrome stays compact */}
      <div className="bg-[#0F1115] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-center text-center">
          <p className="text-[11px] sm:text-xs font-medium tracking-[0.06em] text-slate-100 truncate">
            {brand.announcementText}
            {brand.announcementHighlight && (
              <>
                <span className="text-[#E0313F] mx-2" aria-hidden="true">·</span>
                {brand.announcementHighlight}
              </>
            )}
          </p>
        </div>
      </div>

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-[0_1px_2px_rgba(15,17,21,0.03)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Official Brand Logo & Wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('home');
            }}
            className="flex items-center gap-2.5 sm:gap-3 leading-none shrink-0 group"
            aria-label="Elite Fabrics home"
          >
            <img
              src={brand.logoUrl || '/images/elite-fabrics-logo.png'}
              alt={`${brand.brandName} ${brand.brandHighlight} logo`}
              width={44}
              height={44}
              className="h-10 w-10 sm:h-11 sm:w-11 rounded-full object-contain shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
            />
            <div className="flex flex-col leading-none">
              <span className="text-base sm:text-[19px] font-sans-display font-bold tracking-[0.04em] text-[#0F1115] group-hover:text-[#C81E2B] transition-colors whitespace-nowrap">
                {brand.brandName} {brand.brandHighlight && <span className="text-[#C81E2B]">{brand.brandHighlight}</span>}
              </span>
              <span className="hidden sm:block text-[10px] font-medium uppercase tracking-[0.14em] text-[#1E3A5F] mt-0.5 whitespace-nowrap">
                {brand.subtitle}
              </span>
            </div>
          </a>

          {/* Zone 2: Single-line Primary Navigation */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Main Navigation">
            {navLinks.map((link) => {
              const active = isLinkActive(link.view);
              return (
                <a
                  key={`${link.view}-${link.label}`}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(link.view, link.slug, link.href, link.openInNewTab);
                  }}
                  className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 ${
                    active
                      ? 'text-[#0F1115] border-[#C81E2B] font-semibold'
                      : 'text-slate-600 border-transparent hover:text-[#0F1115] hover:border-[#1E3A5F]/40'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Search Trigger & Optional Saved Bookmarks + Mobile Toggle */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="flex items-center gap-2.5 px-3 sm:px-4 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-[#F8F9FB] hover:bg-slate-100 hover:border-[#0F1115] rounded-md border border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Search products and fabric guides"
            >
              <Search className="w-3.5 h-3.5 text-[#1E3A5F]" />
              <span>Search</span>
              <span className="hidden xl:inline text-[11px] text-slate-400 font-tabular border-l border-slate-200 pl-2">
                ⌘K
              </span>
            </button>

            {savedCount > 0 && (
              <button
                type="button"
                onClick={onOpenSaved}
                className="relative p-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-700 hover:text-[#C81E2B] hover:bg-slate-100 rounded-md border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
                title="Saved Fabric Guides"
                aria-label="Open saved articles"
              >
                <Bookmark className="w-4 h-4" />
                <span className="ml-1 text-xs font-semibold font-tabular text-[#C81E2B]">
                  {savedCount}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#0F1115] hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-3 shadow-xl"
            aria-label="Mobile Navigation"
          >
            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((link) => {
                const active = isLinkActive(link.view);
                return (
                  <a
                    key={`${link.view}-${link.label}`}
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(link.view, link.slug, link.href, link.openInNewTab);
                    }}
                    className={`px-3.5 py-2.5 min-h-[44px] flex items-center rounded-md text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#0F1115] text-white font-semibold border border-[#0F1115]'
                        : 'bg-[#F8F9FB] text-[#0F1115] border border-slate-200 hover:border-[#1E3A5F]'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-xs">
              <a
                href="/collections/summer-outfits"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('collection', 'summer-outfits');
                  setMobileMenuOpen(false);
                }}
                className="flex-1 text-center py-2.5 px-3 rounded border border-slate-200 text-[#1E3A5F] font-semibold hover:bg-slate-50"
              >
                Summer Outfits
              </a>
              <a
                href="/collections/winter-outfits"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('collection', 'winter-outfits');
                  setMobileMenuOpen(false);
                }}
                className="flex-1 text-center py-2.5 px-3 rounded border border-slate-200 text-[#1E3A5F] font-semibold hover:bg-slate-50"
              >
                Winter Outfits
              </a>
            </div>
          </nav>
        )}
      </header>
    </>
  );
};
