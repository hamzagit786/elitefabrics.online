import React from 'react';
import { ArrowRight, BookOpen, Calculator, Layers, Search } from 'lucide-react';
import { Product } from '../../types';
import { ProductCard } from './ProductCard';
import heroAtelierImg from '../../assets/images/storefront_hero_editorial_1794392616187.jpg';
import menCategoryImg from '../../assets/images/category_men_outfits_1794392616091.jpg';
import womenCategoryImg from '../../assets/images/category_women_outfits_1794392616589.jpg';
import childrenCategoryImg from '../../assets/images/category_children_outfits_1794392617142.jpg';
import fabricGuidesPromoImg from '../../assets/images/promo_fabric_guides_1794392617067.jpg';

interface StoreHomeViewProps {
  products: Product[];
  isLoadingProducts: boolean;
  onNavigate: (view: string, idOrSlug?: string) => void;
  onOpenSearch: () => void;
}

export const StoreHomeView: React.FC<StoreHomeViewProps> = ({
  products,
  isLoadingProducts,
  onNavigate,
  onOpenSearch,
}) => {
  const featuredProducts = products.filter((p) => p.featured).slice(0, 6);
  const newArrivalProducts = products.filter((p) => p.newArrival).slice(0, 6);
  const latestProducts = products.slice(0, 8);

  const menCount = products.filter((p) => p.category === 'men').length;
  const womenCount = products.filter((p) => p.category === 'women').length;
  const childrenCount = products.filter((p) => p.category === 'children').length;

  // Dynamic collection tags derived exclusively from real published catalog items
  const liveCollections = Array.from(
    new Set(products.map((p) => p.collectionTag.trim()).filter(Boolean))
  ).slice(0, 6);

  const departments = [
    {
      view: 'men',
      href: '/men',
      title: 'Men',
      subtitle: 'Tailored overshirts, natural linen shirting, chinos, and seasonal layers.',
      image: menCategoryImg,
      count: menCount,
    },
    {
      view: 'women',
      href: '/women',
      title: 'Women',
      subtitle: 'Breathable cotton-silk silhouettes, structured blazers, dresses, and weaves.',
      image: womenCategoryImg,
      count: womenCount,
    },
    {
      view: 'children',
      href: '/children',
      title: 'Children',
      subtitle: 'Soft organic knits, chambray button shirts, and durable everyday cottons.',
      image: childrenCategoryImg,
      count: childrenCount,
    },
  ];

  const handleLink = (e: React.MouseEvent, view: string, slug?: string) => {
    e.preventDefault();
    onNavigate(view, slug);
  };

  return (
    <div className="space-y-16 sm:space-y-24 pb-8">
      {/* 1. Storefront Editorial Hero */}
      <section className="bg-[#F4EFEA] border-b border-[#E4DDD2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#9E472A]">
                  Fashion, Fabrics &amp; Outfits
                </p>
                <h1 className="text-3xl sm:text-5xl font-serif-heading font-bold text-[#1C1C1C] leading-[1.15]">
                  Curated Everyday Apparel Grounded in Textile Craft
                </h1>
                <p className="text-base text-[#4A453E] leading-relaxed max-w-xl">
                  Discover thoughtfully selected outfits for Men, Women, and Children from verified retail listings—paired with our independent fabric library and material care guides.
                </p>
              </div>

              {/* Search Action & Primary CTA */}
              <div className="space-y-4 max-w-lg">
                <button
                  type="button"
                  onClick={onOpenSearch}
                  className="w-full flex items-center justify-between px-4 py-3 min-h-[46px] bg-white border border-[#D4CCC0] hover:border-[#1C1C1C] rounded-lg text-sm text-[#6B655C] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Search className="w-4 h-4 text-[#7A7266] shrink-0" />
                    <span className="truncate">Search outfits, fabrics, or guides...</span>
                  </span>
                  <span className="hidden sm:inline text-xs font-tabular text-[#8C8478] bg-[#FAF8F5] border border-[#E6E0D7] px-2 py-0.5 rounded">
                    ⌘K
                  </span>
                </button>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="/women"
                    onClick={(e) => handleLink(e, 'women')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] bg-[#1C1C1C] hover:bg-[#9E472A] text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap"
                  >
                    <span>Explore Women</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href="/men"
                    onClick={(e) => handleLink(e, 'men')}
                    className="inline-flex items-center justify-center px-5 py-3 min-h-[44px] bg-white hover:bg-[#FAF8F5] text-[#1C1C1C] border border-[#D0C7B8] text-sm font-semibold rounded-md transition-colors whitespace-nowrap"
                  >
                    Explore Men
                  </a>
                  <a
                    href="/fabric-guides"
                    onClick={(e) => handleLink(e, 'fabric-guides')}
                    className="inline-flex items-center justify-center px-4 py-3 min-h-[44px] text-sm font-semibold text-[#9E472A] hover:underline whitespace-nowrap"
                  >
                    Fabric Guides &rarr;
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[16/9] lg:h-full rounded-xl overflow-hidden border border-[#E0D8CC] bg-white">
                <img
                  src={heroAtelierImg}
                  alt="Natural Belgian linen, Egyptian cotton, and tailored coat arranged in a sunlit fashion studio"
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* 2. Departments Showcase: Men / Women / Children */}
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E6E0D7] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9E472A]">
                Shop by Department
              </p>
              <h2 className="text-2xl sm:text-3xl font-serif-heading font-bold text-[#1C1C1C] mt-1">
                Explore Fashion &amp; Outfit Collections
              </h2>
            </div>
            <p className="text-sm text-[#6B655C]">
              Men · Women · Children
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {departments.map((dept) => (
              <a
                key={dept.view}
                href={dept.href}
                onClick={(e) => handleLink(e, dept.view)}
                className="group bg-white border border-[#E6E0D7] rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-[#F5F1EA]">
                    <img
                      src={dept.image}
                      alt={`${dept.title} fashion and outfit collection`}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
                    />
                  </div>
                  <div className="p-5 sm:p-6 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl font-serif-heading font-bold text-[#1C1C1C] group-hover:text-[#9E472A] transition-colors">
                        {dept.title}
                      </h3>
                      {dept.count > 0 && (
                        <span className="text-xs font-medium text-[#6B655C] font-tabular">
                          {dept.count} {dept.count === 1 ? 'item' : 'items'}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#5C554B] leading-relaxed">
                      {dept.subtitle}
                    </p>
                  </div>
                </div>
                <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-[#F4EFE8] flex items-center justify-between text-xs font-semibold text-[#9E472A]">
                  <span>Browse {dept.title}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* 3. Live Product Catalog Sections (Strict: Shown ONLY when real published products exist) */}
        {isLoadingProducts ? (
          <section className="space-y-6" aria-busy="true" aria-label="Loading published outfits">
            <div className="h-7 w-52 bg-[#EFE9DF] rounded animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((slot) => (
                <div key={slot} className="bg-white border border-[#E6E0D7] rounded-xl h-80 animate-pulse" />
              ))}
            </div>
          </section>
        ) : products.length > 0 ? (
          <>
            {featuredProducts.length > 0 && (
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E6E0D7] pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#9E472A]">
                      Curated Selections
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-serif-heading font-bold text-[#1C1C1C] mt-1">
                      Featured Outfits
                    </h2>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-semibold">
                    <a href="/men" onClick={(e) => handleLink(e, 'men')} className="text-[#4A453E] hover:text-[#9E472A]">
                      Men
                    </a>
                    <span aria-hidden="true" className="text-[#C7BFAE]">·</span>
                    <a href="/women" onClick={(e) => handleLink(e, 'women')} className="text-[#4A453E] hover:text-[#9E472A]">
                      Women
                    </a>
                    <span aria-hidden="true" className="text-[#C7BFAE]">·</span>
                    <a href="/children" onClick={(e) => handleLink(e, 'children')} className="text-[#4A453E] hover:text-[#9E472A]">
                      Children
                    </a>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {featuredProducts.map((product) => (
                    <ProductCard key={product.id} product={product} onNavigate={onNavigate} />
                  ))}
                </div>
              </section>
            )}

            {newArrivalProducts.length > 0 && (
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E6E0D7] pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#9E472A]">
                      Fresh Additions
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-serif-heading font-bold text-[#1C1C1C] mt-1">
                      New Arrivals
                    </h2>
                  </div>
                  <p className="text-xs text-[#6B655C]">
                    Verified direct retail links
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {newArrivalProducts.map((product) => (
                    <ProductCard key={product.id} product={product} onNavigate={onNavigate} />
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E6E0D7] pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#9E472A]">
                    Catalog Highlights
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-serif-heading font-bold text-[#1C1C1C] mt-1">
                    Latest Products
                  </h2>
                </div>
                {liveCollections.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B655C]">
                    <span>Collections:</span>
                    {liveCollections.map((col, idx) => (
                      <React.Fragment key={col}>
                        {idx > 0 && <span aria-hidden="true">·</span>}
                        <span className="font-medium text-[#1C1C1C]">{col}</span>
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {latestProducts.map((product) => (
                  <ProductCard key={product.id} product={product} onNavigate={onNavigate} />
                ))}
              </div>
            </section>
          </>
        ) : (
          <section className="bg-white border border-[#E6E0D7] rounded-xl p-8 sm:p-10 text-center space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9E472A]">
              Storefront Catalog
            </p>
            <h2 className="text-2xl font-serif-heading font-bold text-[#1C1C1C]">
              New Apparel Additions Coming Soon
            </h2>
            <p className="text-sm text-[#5C554B] max-w-xl mx-auto leading-relaxed">
              Our seasonal fashion editions are being prepared. While new outfit listings are curated for publication, browse our complete textile reference library, material comparisons, and free garment calculators.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <a
                href="/fabric-guides"
                onClick={(e) => handleLink(e, 'fabric-guides')}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#1C1C1C] hover:bg-[#9E472A] text-white text-xs font-semibold rounded-md transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>Explore Fabric Guides</span>
              </a>
              <a
                href="/tools"
                onClick={(e) => handleLink(e, 'tools')}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#FAF8F5] hover:bg-[#EFE9DF] text-[#1C1C1C] border border-[#D4CCC0] text-xs font-semibold rounded-md transition-colors"
              >
                <Calculator className="w-4 h-4 text-[#9E472A]" />
                <span>Open Textile Tools</span>
              </a>
            </div>
          </section>
        )}

        {/* 4. Fabric Guides Promotional Bridge (Preserved Textile Hub Entry) */}
        <section className="bg-white border border-[#E6E0D7] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 aspect-[16/9] lg:aspect-auto lg:h-full bg-[#F5F1EA] overflow-hidden">
            <img
              src={fabricGuidesPromoImg}
              alt="Curated natural cotton, linen, mulberry silk, and wool fabric swatches with brass shears"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9E472A]">
                <Layers className="w-4 h-4" />
                <span>Independent Textile Encyclopedia</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-serif-heading font-bold text-[#1C1C1C] leading-snug">
                Understand the Fabrics Behind Every Outfit
              </h2>
              <p className="text-sm sm:text-base text-[#5C554B] leading-relaxed">
                Before choosing seasonal garments, explore our 38+ detailed fabric profiles, 20 material comparisons, Pakistani weaving guides, and 12 interactive fabric calculators.
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#6B655C] pt-1">
                <span>Cotton &amp; Lawn GSM</span>
                <span aria-hidden="true">·</span>
                <span>Linen vs Cotton</span>
                <span aria-hidden="true">·</span>
                <span>Garment Care &amp; Shrinkage</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#F0EAE0]">
              <a
                href="/fabric-guides"
                onClick={(e) => handleLink(e, 'fabric-guides')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#1C1C1C] hover:bg-[#9E472A] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap"
              >
                <span>Open Fabric Guides Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
              <a
                href="/fabrics"
                onClick={(e) => handleLink(e, 'fabrics')}
                className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] bg-[#FAF8F5] hover:bg-[#EFE9DF] text-[#1C1C1C] border border-[#D4CCC0] text-xs font-semibold rounded-md transition-colors whitespace-nowrap"
              >
                Browse Fabric Library
              </a>
            </div>
          </div>
        </section>

        {/* Affiliate Notice Footnote (Calm, clear, non-intrusive) */}
        <p className="text-center text-xs text-[#7A7266]">
          Product links open retail listings on Amazon in a new window. As an Amazon Associate, Elite Fabrics earns from qualifying purchases.{' '}
          <a
            href="/affiliate-disclosure"
            onClick={(e) => handleLink(e, 'affiliate-disclosure')}
            className="text-[#9E472A] underline font-medium"
          >
            Read Affiliate Disclosure
          </a>
        </p>
      </div>
    </div>
  );
};
