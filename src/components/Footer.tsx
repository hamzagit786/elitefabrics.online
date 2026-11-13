import React from 'react';

interface FooterProps {
  onNavigate: (view: string, idOrSlug?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const handleLink = (e: React.MouseEvent, view: string, slug?: string) => {
    e.preventDefault();
    onNavigate(view, slug);
  };

  return (
    <footer className="bg-[#191919] text-[#E5E0D8] border-t border-[#33302B] mt-20 pt-14 pb-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand Summary */}
          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-2xl font-serif-heading font-bold text-white tracking-tight">
              Elite Fabrics
            </h3>
            <p className="text-xs uppercase tracking-wider text-[#C2B8A9] font-medium">
              Fashion, Fabrics &amp; Outfits
            </p>
            <p className="text-sm text-[#B8B0A4] leading-relaxed">
              Curated apparel picks across Men&apos;s, Women&apos;s, and Children&apos;s departments alongside our independent textile encyclopedia, comparison guides, and free fabric calculators.
            </p>
            <p className="text-xs text-[#A8A196] leading-relaxed pt-1">
              As an Amazon Associate, Elite Fabrics earns from qualifying purchases.
            </p>
          </div>

          {/* Store Departments */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Shop Apparel
            </h4>
            <ul className="space-y-2 text-sm text-[#CCC4B6]">
              <li>
                <a href="/" onClick={(e) => handleLink(e, 'home')} className="hover:text-white transition-colors">
                  Store Home
                </a>
              </li>
              <li>
                <a href="/men" onClick={(e) => handleLink(e, 'men')} className="hover:text-white transition-colors">
                  Men&apos;s Outfits
                </a>
              </li>
              <li>
                <a href="/women" onClick={(e) => handleLink(e, 'women')} className="hover:text-white transition-colors">
                  Women&apos;s Fashion
                </a>
              </li>
              <li>
                <a href="/children" onClick={(e) => handleLink(e, 'children')} className="hover:text-white transition-colors">
                  Children&apos;s Apparel
                </a>
              </li>
              <li>
                <a
                  href="/affiliate-disclosure"
                  onClick={(e) => handleLink(e, 'affiliate-disclosure')}
                  className="hover:text-white transition-colors"
                >
                  Affiliate Disclosure
                </a>
              </li>
            </ul>
          </div>

          {/* Preserved Textile Library */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Fabric Guides &amp; Tools
            </h4>
            <ul className="space-y-2 text-sm text-[#CCC4B6]">
              <li>
                <a
                  href="/fabric-guides"
                  onClick={(e) => handleLink(e, 'fabric-guides')}
                  className="hover:text-white transition-colors"
                >
                  Fabric Guides Hub
                </a>
              </li>
              <li>
                <a href="/fabrics" onClick={(e) => handleLink(e, 'fabrics')} className="hover:text-white transition-colors">
                  Fabric Library (38+ Types)
                </a>
              </li>
              <li>
                <a href="/comparisons" onClick={(e) => handleLink(e, 'comparisons')} className="hover:text-white transition-colors">
                  Fabric Comparisons
                </a>
              </li>
              <li>
                <a href="/pakistani" onClick={(e) => handleLink(e, 'pakistani')} className="hover:text-white transition-colors">
                  Pakistani Fabrics Heritage
                </a>
              </li>
              <li>
                <a href="/tools" onClick={(e) => handleLink(e, 'tools')} className="hover:text-white transition-colors">
                  GSM &amp; Yardage Calculators
                </a>
              </li>
              <li>
                <a href="/articles" onClick={(e) => handleLink(e, 'articles')} className="hover:text-white transition-colors">
                  Textile Research Articles
                </a>
              </li>
            </ul>
          </div>

          {/* Information & Legal */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Company &amp; Policies
            </h4>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-[#CCC4B6]">
              <li>
                <a href="/about" onClick={(e) => handleLink(e, 'about')} className="hover:text-white transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => handleLink(e, 'contact')} className="hover:text-white transition-colors">
                  Contact
                </a>
              </li>
              <li>
                <a href="/privacy-policy" onClick={(e) => handleLink(e, 'privacy-policy')} className="hover:text-white transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms" onClick={(e) => handleLink(e, 'terms')} className="hover:text-white transition-colors">
                  Terms
                </a>
              </li>
              <li>
                <a href="/editorial-policy" onClick={(e) => handleLink(e, 'editorial-policy')} className="hover:text-white transition-colors">
                  Editorial Policy
                </a>
              </li>
              <li>
                <a href="/advertising-policy" onClick={(e) => handleLink(e, 'advertising-policy')} className="hover:text-white transition-colors">
                  Ad Policy
                </a>
              </li>
              <li>
                <a href="/disclaimer" onClick={(e) => handleLink(e, 'disclaimer')} className="hover:text-white transition-colors">
                  Disclaimer
                </a>
              </li>
              <li>
                <a href="/partnerships" onClick={(e) => handleLink(e, 'partnerships')} className="hover:text-white transition-colors">
                  Partnerships
                </a>
              </li>
              <li>
                <a href="/cookie-policy" onClick={(e) => handleLink(e, 'cookie-policy')} className="hover:text-white transition-colors">
                  Cookies
                </a>
              </li>
              <li>
                <a href="/sitemap" onClick={(e) => handleLink(e, 'sitemap')} className="hover:text-white transition-colors">
                  Sitemap
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Row */}
        <div className="pt-6 border-t border-[#2A2723] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#8E867A]">
          <p>&copy; 2026 Elite Fabrics. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <a
              href="/affiliate-disclosure"
              onClick={(e) => handleLink(e, 'affiliate-disclosure')}
              className="hover:text-[#CCC4B6] transition-colors"
            >
              Amazon Affiliate Disclosure
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/admin"
              onClick={(e) => handleLink(e, 'admin')}
              className="hover:text-[#CCC4B6] transition-colors"
            >
              Owner Portal
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
