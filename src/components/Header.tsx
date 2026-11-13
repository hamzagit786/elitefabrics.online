import React, { useState } from 'react';
import { Search, Bookmark, Menu, X } from 'lucide-react';

interface HeaderProps {
  currentView: string;
  onNavigate: (view: string, idOrSlug?: string) => void;
  onOpenSearch: () => void;
  savedCount: number;
  onOpenSaved: () => void;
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
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Home', view: 'home', href: '/' },
    { label: 'Men', view: 'men', href: '/men' },
    { label: 'Women', view: 'women', href: '/women' },
    { label: 'Children', view: 'children', href: '/children' },
    { label: 'Fabric Guides', view: 'fabric-guides', href: '/fabric-guides' },
    { label: 'About', view: 'about', href: '/about' },
    { label: 'Contact', view: 'contact', href: '/contact' },
  ];

  const handleNavClick = (view: string) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  const isLinkActive = (view: string) => {
    if (view === 'fabric-guides') {
      return FABRIC_GUIDE_VIEWS.has(currentView);
    }
    return currentView === view;
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E6E0D7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-6">
        {/* Zone 1: Clean Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home');
          }}
          className="text-xl sm:text-2xl font-serif-heading font-bold tracking-tight text-[#1C1C1C] hover:text-[#9E472A] transition-colors whitespace-nowrap shrink-0"
        >
          ELITE FABRICS
        </a>

        {/* Zone 2: Single-line Primary Navigation */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Main Navigation">
          {navLinks.map((link) => {
            const active = isLinkActive(link.view);
            return (
              <a
                key={link.view}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(link.view);
                }}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  active
                    ? 'text-[#1C1C1C] border-[#9E472A] font-semibold'
                    : 'text-[#524B42] border-transparent hover:text-[#1C1C1C] hover:border-[#D0C7B8]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Search Action & Optional Saved Bookmarks + Mobile Toggle */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-medium text-[#1C1C1C] bg-white hover:bg-[#F2EDE4] rounded-md border border-[#D9D1C5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Search outfits, categories, and fabric guides"
          >
            <Search className="w-3.5 h-3.5 text-[#6B655C]" />
            <span>Search</span>
            <span className="hidden xl:inline text-[11px] text-[#8C8478] font-tabular">⌘K</span>
          </button>

          {savedCount > 0 && (
            <button
              type="button"
              onClick={onOpenSaved}
              className="relative p-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#4A453E] hover:text-[#9E472A] hover:bg-[#F2EDE4] rounded-md border border-transparent hover:border-[#D9D1C5] transition-colors cursor-pointer"
              title="Saved Fabric Guides"
              aria-label="Open saved articles"
            >
              <Bookmark className="w-4 h-4" />
              <span className="ml-1 text-xs font-semibold font-tabular text-[#9E472A]">
                {savedCount}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#1C1C1C] hover:bg-[#EFE9DF] rounded-md transition-colors cursor-pointer"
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
          className="lg:hidden bg-[#FAF8F5] border-t border-[#E6E0D7] px-4 py-4 space-y-1.5 shadow-lg"
          aria-label="Mobile Navigation"
        >
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((link) => {
              const active = isLinkActive(link.view);
              return (
                <a
                  key={link.view}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(link.view);
                  }}
                  className={`px-3.5 py-2.5 min-h-[44px] flex items-center rounded-md text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#1C1C1C] text-white font-semibold'
                      : 'bg-white text-[#1C1C1C] border border-[#E6E0D7] hover:bg-[#F2EDE4]'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
};
