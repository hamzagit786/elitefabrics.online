import React from 'react';
import { ShieldCheck, ExternalLink, Info } from 'lucide-react';

interface AffiliateDisclosureViewProps {
  onNavigate: (view: string, idOrSlug?: string) => void;
}

export const AffiliateDisclosureView: React.FC<AffiliateDisclosureViewProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
      <div className="border-b border-[#E6E0D7] pb-6 space-y-2">
        <div className="flex items-center gap-2 text-xs text-[#9E472A] font-semibold">
          <ShieldCheck className="w-4 h-4" />
          <span>Commercial Transparency</span>
          <span aria-hidden="true">·</span>
          <span>elitefabrics.online</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-serif-heading font-bold text-[#1C1C1C]">
          Affiliate &amp; Amazon Associates Disclosure
        </h1>
        <p className="text-sm text-[#6B655C]">
          Updated November 2026
        </p>
      </div>

      <div className="space-y-8 text-sm sm:text-base text-[#3E3A34] leading-relaxed">
        <section className="p-6 bg-white border border-[#E6E0D7] rounded-xl space-y-3">
          <h2 className="text-xl font-serif-heading font-bold text-[#1C1C1C]">
            Amazon Associates Program Notice
          </h2>
          <p className="font-medium text-[#1C1C1C]">
            As an Amazon Associate, Elite Fabrics earns from qualifying purchases.
          </p>
          <p>
            Elite Fabrics features curated men&apos;s, women&apos;s, and children&apos;s apparel and outfits alongside our independent textile education resources. When you click a <strong>Shop Now</strong> button on any product card or product page on <strong>https://elitefabrics.online</strong>, you are directed to the retailer&apos;s official product listing on Amazon using an affiliate referral link.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-serif-heading font-bold text-[#1C1C1C]">
            1. Zero Additional Cost to Visitors
          </h2>
          <p>
            Clicking an affiliate link never increases the price you pay on Amazon. Any referral commission earned by Elite Fabrics comes solely from the merchant&apos;s affiliate program allocation and supports the maintenance of our fashion curation and free textile tools.
          </p>
        </section>

        <section className="space-y-3 border-t border-[#EAE3D9] pt-6">
          <h2 className="text-xl font-serif-heading font-bold text-[#1C1C1C]">
            2. Pricing, Discounts &amp; Availability Accuracy
          </h2>
          <p>
            Product prices, promotional discounts, colour options, size stock, and fulfillment terms displayed on Elite Fabrics are entered during catalog curation and may change dynamically on Amazon. Please confirm final pricing, shipping charges, seller warranty, and stock status directly on the linked Amazon product page before placing an order.
          </p>
          <p>
            All checkout, payment processing, shipping, and customer returns are handled directly by Amazon or its marketplace sellers, never by Elite Fabrics.
          </p>
        </section>

        <section className="space-y-3 border-t border-[#EAE3D9] pt-6">
          <h2 className="text-xl font-serif-heading font-bold text-[#1C1C1C]">
            3. Separation From Textile Education Research
          </h2>
          <p>
            Our textile guides, fiber profiles, calculators, and material comparisons are governed by our{' '}
            <button
              type="button"
              onClick={() => onNavigate('editorial-policy')}
              className="text-[#9E472A] underline font-semibold cursor-pointer"
            >
              Editorial Policy
            </button>
            . Affiliate storefront curation never influences our objective textile fiber ratings, care guidance, or scientific references.
          </p>
        </section>

        <div className="p-5 bg-[#FAF8F5] border border-[#E2DBD0] rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-[#9E472A] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-[#4A453E]">
              Questions regarding our storefront links or disclosures? Reach out through our Contact page or review our Privacy Policy.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1C1C1C] text-white text-xs font-semibold rounded-md hover:bg-[#333333] transition-colors shrink-0 cursor-pointer"
          >
            <span>Contact Team</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
