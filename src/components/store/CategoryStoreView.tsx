import React, { useMemo, useState, useEffect } from 'react';
import { Search, SlidersHorizontal, ArrowRight, BookOpen } from 'lucide-react';
import { Product, ProductCategory } from '../../types';
import { ProductCard } from './ProductCard';
import { CATEGORY_LABELS } from '../../utils/storeHelpers';
import menBannerImg from '../../assets/images/category_men_outfits_1794392616091.jpg';
import womenBannerImg from '../../assets/images/category_women_outfits_1794392616589.jpg';
import childrenBannerImg from '../../assets/images/category_children_outfits_1794392617142.jpg';

interface CategoryStoreViewProps {
  category: ProductCategory;
  products: Product[];
  isLoadingProducts: boolean;
  onNavigate: (view: string, idOrSlug?: string) => void;
}

type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'discount-desc';

const CATEGORY_COPY: Record<
  ProductCategory,
  { heading: string; description: string; image: string; guideTip: string; guideView: string; guideSlug?: string }
> = {
  men: {
    heading: "Men's Outfits & Tailored Essentials",
    description:
      'Breathable cotton shirting, textured linen overshirts, structured trousers, and seasonal layers curated for lasting wear.',
    image: menBannerImg,
    guideTip: 'Explore our Cotton vs Linen fabric comparison to pick the ideal summer or mid-weight weave.',
    guideView: 'comparison',
    guideSlug: 'cotton-vs-linen',
  },
  women: {
    heading: "Women's Fashion & Everyday Outfits",
    description:
      'Refined dresses, natural cotton-silk silhouettes, tailored outerwear, and versatile seasonal apparel picked with material focus.',
    image: womenBannerImg,
    guideTip: 'Review our Silk vs Satin weave guide and garment washing reference to preserve delicate drapes.',
    guideView: 'comparison',
    guideSlug: 'silk-vs-satin',
  },
  children: {
    heading: "Children's Natural Fiber Apparel",
    description:
      'Comfortable breathable organic cotton knits, chambray button-downs, and durable playwear chosen with gentle textiles in mind.',
    image: childrenBannerImg,
    guideTip: 'Consult our Fabric Care & Laundry Science guide for gentle stain removal on children’s cotton wear.',
    guideView: 'care',
  },
};

export const CategoryStoreView: React.FC<CategoryStoreViewProps> = ({
  category,
  products,
  isLoadingProducts,
  onNavigate,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCollection, setSelectedCollection] = useState('all');
  const [onlyDiscounted, setOnlyDiscounted] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    setSearchTerm('');
    setSelectedCollection('all');
    setOnlyDiscounted(false);
    setSortBy('newest');
    setVisibleCount(12);
  }, [category]);

  const categoryProducts = useMemo(
    () => products.filter((p) => p.category === category),
    [products, category]
  );

  const availableCollections = useMemo(() => {
    const set = new Set<string>();
    categoryProducts.forEach((p) => {
      if (p.collectionTag.trim()) set.add(p.collectionTag.trim());
    });
    return Array.from(set).sort();
  }, [categoryProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    const list = categoryProducts.filter((p) => {
      if (selectedCollection !== 'all' && p.collectionTag.trim() !== selectedCollection) {
        return false;
      }
      if (onlyDiscounted && p.discountPercent <= 0) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.collectionTag.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.fabricNote.toLowerCase().includes(q) ||
        p.colors.some((c) => c.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.salePrice - b.salePrice);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.salePrice - a.salePrice);
    } else if (sortBy === 'discount-desc') {
      sorted.sort((a, b) => b.discountPercent - a.discountPercent);
    } else {
      sorted.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
    }
    return sorted;
  }, [categoryProducts, searchTerm, selectedCollection, onlyDiscounted, sortBy]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);
  const meta = CATEGORY_COPY[category];

  return (
    <div className="space-y-10 pb-12">
      {/* Category Header Banner */}
      <section className="bg-[#F4EFEA] border-b border-[#E4DDD2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <nav className="text-xs text-[#6B655C] mb-4 flex items-center gap-2" aria-label="Breadcrumb">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
              className="hover:text-[#1C1C1C]"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-[#1C1C1C] font-semibold">{CATEGORY_LABELS[category]}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9E472A]">
                {CATEGORY_LABELS[category]} Department
              </p>
              <h1 className="text-3xl sm:text-4xl font-serif-heading font-bold text-[#1C1C1C] leading-tight">
                {meta.heading}
              </h1>
              <p className="text-sm sm:text-base text-[#524B42] max-w-2xl leading-relaxed">
                {meta.description}
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-[16/9] rounded-xl overflow-hidden border border-[#E0D8CC] bg-white">
                <img
                  src={meta.image}
                  alt={meta.heading}
                  loading="eager"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Search, Filter & Sort Toolbar */}
        <div className="bg-white border border-[#E6E0D7] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#7A7266] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={`Search ${CATEGORY_LABELS[category].toLowerCase()} outfits...`}
                className="w-full pl-10 pr-4 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D9D1C5] rounded-md text-sm text-[#1C1C1C] placeholder-[#7A7266] focus:outline-none focus:border-[#1C1C1C]"
              />
            </div>

            {availableCollections.length > 0 && (
              <select
                value={selectedCollection}
                onChange={(e) => setSelectedCollection(e.target.value)}
                aria-label="Filter by collection"
                className="px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D9D1C5] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
              >
                <option value="all">All Collections</option>
                {availableCollections.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setOnlyDiscounted((prev) => !prev)}
              className={`inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-md text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                onlyDiscounted
                  ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]'
                  : 'bg-[#FAF8F5] text-[#4A453E] border-[#D9D1C5] hover:bg-[#EFE9DF]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>On Sale Only</span>
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4">
            <span className="text-xs text-[#6B655C] font-tabular whitespace-nowrap">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D9D1C5] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
            >
              <option value="newest">Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="discount-desc">Biggest Discount</option>
            </select>
          </div>
        </div>

        {/* Product Grid or Clean Empty State */}
        {isLoadingProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="bg-white border border-[#E6E0D7] rounded-xl h-80 animate-pulse" />
            ))}
          </div>
        ) : displayedProducts.length > 0 ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedProducts.map((product) => (
                <ProductCard key={product.id} product={product} onNavigate={onNavigate} />
              ))}
            </div>

            {filteredProducts.length > visibleCount && (
              <div className="text-center pt-4">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 12)}
                  className="px-6 py-3 min-h-[44px] bg-white hover:bg-[#F2EDE4] text-[#1C1C1C] border border-[#D0C7B8] text-xs font-semibold rounded-md transition-colors cursor-pointer"
                >
                  Load More ({filteredProducts.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white border border-[#E6E0D7] rounded-xl p-10 text-center space-y-4">
            <h2 className="text-xl font-serif-heading font-bold text-[#1C1C1C]">
              {categoryProducts.length === 0
                ? `No Published ${CATEGORY_LABELS[category]} Outfits Yet`
                : 'No Matching Products'}
            </h2>
            <p className="text-sm text-[#5C554B] max-w-lg mx-auto leading-relaxed">
              {categoryProducts.length === 0
                ? `We are currently curating new ${CATEGORY_LABELS[category].toLowerCase()} listings for this department. In the meantime, explore our other departments or read our fabric reference guides.`
                : 'Try clearing your active search keyword or filter toggles.'}
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              {(searchTerm || selectedCollection !== 'all' || onlyDiscounted) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCollection('all');
                    setOnlyDiscounted(false);
                  }}
                  className="px-4 py-2.5 min-h-[42px] bg-[#1C1C1C] text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
              <a
                href="/fabric-guides"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('fabric-guides');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] bg-[#FAF8F5] text-[#1C1C1C] border border-[#D9D1C5] text-xs font-semibold rounded-md hover:bg-[#EFE9DF]"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#9E472A]" />
                <span>Browse Fabric Guides</span>
              </a>
            </div>
          </div>
        )}

        {/* Relevant Textile Knowledge Companion Card */}
        <section className="bg-white border border-[#E6E0D7] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9E472A]">
              Fabric Care &amp; Buying Note
            </p>
            <p className="text-sm sm:text-base text-[#3E3A34]">{meta.guideTip}</p>
          </div>
          <a
            href={meta.guideSlug ? `/${meta.guideView}/${meta.guideSlug}` : `/${meta.guideView}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(meta.guideView, meta.guideSlug);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] bg-[#FAF8F5] hover:bg-[#EFE9DF] text-[#1C1C1C] border border-[#D4CCC0] text-xs font-semibold rounded-md shrink-0 whitespace-nowrap transition-colors"
          >
            <span>Read Textile Guide</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#9E472A]" />
          </a>
        </section>
      </div>
    </div>
  );
};
