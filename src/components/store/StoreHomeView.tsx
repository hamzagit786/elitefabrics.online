import React from 'react';
import { ArrowRight, BookOpen, Calculator, Layers, Scale, ShieldCheck, Sparkles } from 'lucide-react';
import { Product, StoreCategoryItem } from '../../types';
import { ProductCard } from './ProductCard';

import heroMarketplaceImg from '../../assets/images/marketplace_hero_black_white_red_1798296719312.jpg';
import catWomenImg from '../../assets/images/category_women_outfits_1794392616589.jpg';
import catMenImg from '../../assets/images/category_men_outfits_1794392616091.jpg';
import catChildrenImg from '../../assets/images/category_children_outfits_1794392617142.jpg';
import catFabricsImg from '../../assets/images/department_fabrics_editorial_1798298294291.jpg';
import summerCollectionImg from '../../assets/images/collection_summer_outfits_1798296718298.jpg';
import winterCollectionImg from '../../assets/images/collection_winter_outfits_1798296719696.jpg';
import promoGuidesImg from '../../assets/images/promo_fabric_guides_1794392617067.jpg';

interface StoreHomeViewProps {
  products: Product[];
  loading: boolean;
  storeCategories?: StoreCategoryItem[];
  onNavigate: (view: string, idOrSlug?: string) => void;
}

export const StoreHomeView: React.FC<StoreHomeViewProps> = ({
  products,
  loading,
  storeCategories,
  onNavigate,
}) => {
  // Featured Products: prioritize explicitly flagged featured products, fallback to published items
  const flaggedFeatured = products.filter((p) => p.featured);
  const featuredProducts = (flaggedFeatured.length > 0 ? flaggedFeatured : products).slice(0, 8);

  // Latest Arrivals: newest published items flagged as newArrival, or newest overall
  const flaggedLatest = products.filter((p) => p.newArrival);
  const latestArrivals = (flaggedLatest.length > 0 ? flaggedLatest : products)
    .slice()
    .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0))
    .slice(0, 4);

  // Popular Outfits: genuine published subset (prefer discounted/multi-image items, avoid repeating Featured where possible)
  const featuredIds = new Set(featuredProducts.map((p) => p.id));
  const discountedOrMulti = products
    .filter((p) => p.discountPercent > 0 || p.imageCount >= 2 || !featuredIds.has(p.id))
    .slice(0, 4);
  const popularOutfits = discountedOrMulti.length > 0 ? discountedOrMulti : [];

  const mainCategories: {
    key: string;
    view: string;
    href: string;
    label: string;
    subtitle: string;
    image: string;
    count: number;
  }[] = [
    {
      key: 'women',
      view: 'women',
      href: '/women',
      label: "Women's Fashion",
      subtitle: 'Dresses, tailored separates, knitwear & seasonal styles',
      image: catWomenImg,
      count: products.filter((p) => p.category === 'women').length,
    },
    {
      key: 'men',
      view: 'men',
      href: '/men',
      label: "Men's Fashion",
      subtitle: 'Crisp shirts, outerwear, trousers & everyday essentials',
      image: catMenImg,
      count: products.filter((p) => p.category === 'men').length,
    },
    {
      key: 'children',
      view: 'children',
      href: '/children',
      label: "Children's Fashion",
      subtitle: 'Breathable, durable outfits crafted for daily comfort',
      image: catChildrenImg,
      count: products.filter((p) => p.category === 'children').length,
    },
  ];

  const guideLinks = [
    { label: 'Fabric Guides', view: 'fabric-guides', href: '/fabric-guides', icon: BookOpen },
    { label: 'Textile Knowledge', view: 'articles', href: '/articles', icon: Sparkles },
    { label: 'Fabric Comparisons', view: 'comparisons', href: '/comparisons', icon: Scale },
    { label: 'Fabric Care', view: 'care', href: '/care', icon: ShieldCheck },
    { label: 'Textile Glossary', view: 'glossary', href: '/glossary', icon: Layers },
    { label: 'Calculators & Tools', view: 'tools', href: '/tools', icon: Calculator },
  ];

  const handleLink = (e: React.MouseEvent, view: string, slug?: string) => {
    e.preventDefault();
    onNavigate(view, slug);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-16 sm:space-y-20 pb-12">
      {/* 1. Editorial Hero Banner */}
      <section className="relative bg-[#0F1115] overflow-hidden">
        <img
          src={heroMarketplaceImg}
          alt="Tailored black blazer, crisp white shirt, and deep red scarf against a slate-blue backdrop"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0F1115]/95 via-[#0F1115]/78 to-[#1E3A5F]/45"
          aria-hidden="true"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-2xl space-y-5">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] text-[#F87171]">
              ELITE FABRICS
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-sans-display font-bold text-white tracking-tight leading-[1.06] text-balance">
              Fashion, Fabrics &amp; Outfits
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              Curated Everyday Apparel Grounded in Textile Craft.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => scrollToSection('shop-by-category')}
                className="min-h-[48px] px-7 py-3 bg-[#C81E2B] hover:bg-[#A61722] text-white text-sm font-semibold uppercase tracking-wider rounded-md inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Shop Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="/fabric-guides"
                onClick={(e) => handleLink(e, 'fabric-guides')}
                className="min-h-[48px] px-6 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/30 text-sm font-semibold rounded-md inline-flex items-center gap-2 backdrop-blur-xs transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>Fabric Guides</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category: Women's Fashion, Men's Fashion, Children's Fashion */}
      <section id="shop-by-category" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C81E2B]">
              Departments
            </p>
            <h2 className="text-2xl sm:text-3xl font-serif-heading font-bold text-[#0F1115] mt-1">
              Shop by Category
            </h2>
          </div>
          <p className="text-sm text-slate-500">
            Women&apos;s, Men&apos;s &amp; Children&apos;s Fashion
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {mainCategories.map((cat) => (
            <a
              key={cat.key}
              href={cat.href}
              onClick={(e) => handleLink(e, cat.view)}
              className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:border-[#0F1115] hover:shadow-lg"
            >
              <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                <img
                  src={cat.image}
                  alt={cat.label}
                  loading="lazy"
                  className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0F1115]/75 via-[#0F1115]/10 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-2">
                  <span className="text-xl sm:text-2xl font-sans-display font-bold text-white tracking-tight">
                    {cat.label}
                  </span>
                  {cat.count > 0 && (
                    <span className="text-xs font-semibold text-white font-tabular">
                      {cat.count} {cat.count === 1 ? 'item' : 'items'}
                    </span>
                  )}
                </div>
              </div>
              <div className="p-4 sm:p-5 flex items-center justify-between gap-3 mt-auto">
                <p className="text-xs sm:text-sm text-slate-600 leading-snug">{cat.subtitle}</p>
                <ArrowRight className="w-4 h-4 text-[#1E3A5F] group-hover:text-[#C81E2B] shrink-0 transition-colors" />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 3. Featured Products (real published products only; single clean empty state when catalog is empty) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1E3A5F]">
              Curated Selection
            </p>
            <h2 className="text-2xl sm:text-3xl font-serif-heading font-bold text-[#0F1115] mt-1">
              Featured Products
            </h2>
          </div>
          {products.length > 0 && (
            <span className="text-xs font-semibold text-slate-500 font-tabular">
              Showing {featuredProducts.length} of {products.length} published {products.length === 1 ? 'item' : 'items'}
            </span>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/5] bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-20 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-200 rounded" />
                  <div className="h-6 w-24 bg-slate-200 rounded" />
                  <div className="h-10 w-full bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : featuredProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center space-y-4">
            <h3 className="text-xl sm:text-2xl font-serif-heading font-bold text-[#0F1115]">
              New Apparel Additions Coming Soon
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Curated Women&apos;s, Men&apos;s, and Children&apos;s listings are published here as they are added. In the meantime, explore our complete fabric library, comparisons, and free textile calculators.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <a
                href="/fabric-guides"
                onClick={(e) => handleLink(e, 'fabric-guides')}
                className="min-h-[42px] px-5 py-2 bg-[#0F1115] hover:bg-[#C81E2B] text-white text-xs font-semibold uppercase tracking-wider rounded-md inline-flex items-center gap-2 transition-colors"
              >
                <span>Browse Fabric Guides</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onNavigate={onNavigate}
                storeCategories={storeCategories}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. Latest Arrivals (shown when real published products exist) */}
      {!loading && latestArrivals.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C81E2B]">
                Just Added
              </p>
              <h2 className="text-2xl sm:text-3xl font-serif-heading font-bold text-[#0F1115] mt-1">
                Latest Arrivals
              </h2>
            </div>
            <p className="text-sm text-slate-500">Most recently published styles</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {latestArrivals.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onNavigate={onNavigate}
                storeCategories={storeCategories}
              />
            ))}
          </div>
        </section>
      )}

      {/* 5. Popular Outfits (real published subset — no fake views or sales metrics) */}
      {!loading && products.length >= 2 && popularOutfits.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1E3A5F]">
                Editor Picks
              </p>
              <h2 className="text-2xl sm:text-3xl font-serif-heading font-bold text-[#0F1115] mt-1">
                Popular Outfits
              </h2>
            </div>
            <p className="text-sm text-slate-500">Selected apparel and seasonal highlights</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {popularOutfits.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onNavigate={onNavigate}
                storeCategories={storeCategories}
              />
            ))}
          </div>
        </section>
      )}

      {/* 6. Fashion Collections */}
      <section
        id="fashion-collections"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 scroll-mt-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1E3A5F]">
              Seasonal Edits
            </p>
            <h2 className="text-2xl sm:text-3xl font-serif-heading font-bold text-[#0F1115] mt-1">
              Fashion Collections
            </h2>
          </div>
          <p className="text-sm text-slate-500">
            Curated by weave weight, fabric feel &amp; season
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <a
            href="/collections/summer-outfits"
            onClick={(e) => handleLink(e, 'collection', 'summer-outfits')}
            className="group relative aspect-[4/3] bg-[#0F1115] rounded-xl overflow-hidden block border border-slate-200"
          >
            <img
              src={summerCollectionImg}
              alt="Summer outfits featuring breathable white linen shirts and slate-blue cotton trousers"
              loading="lazy"
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0F1115]/90 via-[#0F1115]/30 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute bottom-5 left-5 right-5 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-200">
                Lightweight Weaves
              </p>
              <h3 className="text-2xl font-serif-heading font-bold text-white">
                Summer Outfits
              </h3>
              <span className="inline-flex items-center gap-1.5 pt-1 text-xs font-bold uppercase tracking-wider text-white group-hover:text-[#F87171] transition-colors">
                Explore Collection <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </a>

          <a
            href="/collections/winter-outfits"
            onClick={(e) => handleLink(e, 'collection', 'winter-outfits')}
            className="group relative aspect-[4/3] bg-[#0F1115] rounded-xl overflow-hidden block border border-slate-200"
          >
            <img
              src={winterCollectionImg}
              alt="Winter outfits featuring a black wool overcoat, charcoal knit turtleneck, and crimson wool scarf"
              loading="lazy"
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0F1115]/90 via-[#0F1115]/30 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute bottom-5 left-5 right-5 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F87171]">
                Warm Layers
              </p>
              <h3 className="text-2xl font-serif-heading font-bold text-white">
                Winter Outfits
              </h3>
              <span className="inline-flex items-center gap-1.5 pt-1 text-xs font-bold uppercase tracking-wider text-white group-hover:text-[#F87171] transition-colors">
                Explore Collection <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </a>

          <a
            href="/collections/fabrics"
            onClick={(e) => handleLink(e, 'collection', 'fabrics')}
            className="group relative aspect-[4/3] bg-[#0F1115] rounded-xl overflow-hidden block border border-slate-200"
          >
            <img
              src={catFabricsImg}
              alt="Curated natural cotton, linen, and wool suiting fabrics"
              loading="lazy"
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0F1115]/90 via-[#0F1115]/30 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute bottom-5 left-5 right-5 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-200">
                Yardage &amp; Suiting
              </p>
              <h3 className="text-2xl font-serif-heading font-bold text-white">
                Fabrics Collection
              </h3>
              <span className="inline-flex items-center gap-1.5 pt-1 text-xs font-bold uppercase tracking-wider text-white group-hover:text-[#F87171] transition-colors">
                Explore Collection <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </a>
        </div>
      </section>

      {/* 7. Fabric Guides Hub (All preserved educational textile resources) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#0F1115] text-white rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 border border-slate-800">
          <div className="lg:col-span-5 relative min-h-[260px]">
            <img
              src={promoGuidesImg}
              alt="Natural woven cotton, linen, and textile fabric swatches"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          </div>
          <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-center space-y-6">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F87171]">
                Textile Knowledge Base
              </p>
              <h2 className="text-2xl sm:text-4xl font-serif-heading font-bold text-white leading-tight text-balance">
                Fabric Guides &amp; Care Library
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                Our full independent textile archive remains free to explore—38+ fabric profiles, 77+ articles, comparisons, Pakistani heritage weaves, glossary definitions, and 12 calculators.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {guideLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.view}
                    href={item.href}
                    onClick={(e) => handleLink(e, item.view)}
                    className="px-3.5 py-2.5 bg-white/5 hover:bg-[#1E3A5F] border border-white/15 hover:border-[#1E3A5F] rounded-lg text-xs font-semibold text-slate-100 inline-flex items-center gap-2 transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#F87171] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Compact Affiliate Disclosure Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p>
            <strong className="text-[#0F1115]">Affiliate Disclosure:</strong> As an Amazon Associate, Elite Fabrics earns from qualifying purchases. Prices and availability should always be confirmed on Amazon before ordering.
          </p>
          <a
            href="/affiliate-disclosure"
            onClick={(e) => handleLink(e, 'affiliate-disclosure')}
            className="text-[#1E3A5F] hover:text-[#C81E2B] font-semibold underline whitespace-nowrap shrink-0"
          >
            Read Disclosure
          </a>
        </div>
      </section>
    </div>
  );
};
