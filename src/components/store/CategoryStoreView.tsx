import React, { useMemo, useState, useEffect } from 'react';
import { Search, SlidersHorizontal, ArrowLeft } from 'lucide-react';
import { Product, ProductCategory, StoreCategoryItem } from '../../types';
import { ProductCard } from './ProductCard';
import {
  CATEGORY_LABELS,
  calculateDiscountPercent,
  getStoreCategoryLabel,
  mergeStoreCategories,
} from '../../utils/storeHelpers';

interface CategoryStoreViewProps {
  category?: ProductCategory;
  collectionSlug?: string;
  products: Product[];
  loading: boolean;
  storeCategories?: StoreCategoryItem[];
  onNavigate: (view: string, idOrSlug?: string) => void;
}

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'discount';

export const CategoryStoreView: React.FC<CategoryStoreViewProps> = ({
  category,
  collectionSlug,
  products,
  loading,
  storeCategories = [],
  onNavigate,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedStoreCategory, setSelectedStoreCategory] = useState<string>('all');
  const [selectedSeason, setSelectedSeason] = useState<string>('all');
  const [onlyDiscounted, setOnlyDiscounted] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [visibleCount, setVisibleCount] = useState(12);

  const allCategories = useMemo(
    () => mergeStoreCategories(storeCategories),
    [storeCategories]
  );

  useEffect(() => {
    setVisibleCount(12);
    setSearchTerm('');
    setSelectedDepartment('all');
    setSelectedStoreCategory('all');
    setSelectedSeason('all');
  }, [category, collectionSlug]);

  const activeCategoryMeta = collectionSlug
    ? allCategories.find((c) => c.slug === collectionSlug)
    : undefined;

  const headingTitle = collectionSlug
    ? activeCategoryMeta?.name || getStoreCategoryLabel(collectionSlug, allCategories)
    : category
      ? `${CATEGORY_LABELS[category]} Fashion & Outfits`
      : 'All Apparel';

  const headingDescription = collectionSlug
    ? activeCategoryMeta?.description ||
      'Curated pieces grouped by weave weight, seasonality, and styling versatility.'
    : category === 'men'
      ? "Curated men's shirts, everyday essentials, tailored layers, and seasonal menswear selections."
      : category === 'women'
        ? "Refined women's outfits, dresses, seasonal silhouettes, and breathable natural-fiber styles."
        : category === 'fabrics'
          ? 'Curated unstitched fabrics, textile yardage, and specialty natural or blended weaves.'
          : "Durable, breathable children's apparel selected for everyday comfort and easy garment care.";

  const baseProducts = useMemo(() => {
    if (collectionSlug === 'fabrics') {
      return products.filter((p) => p.category === 'fabrics' || (p.storeCategory || 'other') === 'fabrics');
    }
    if (collectionSlug) {
      return products.filter((p) => (p.storeCategory || 'other') === collectionSlug);
    }
    if (category) {
      return products.filter((p) => p.category === category);
    }
    return products;
  }, [products, category, collectionSlug]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    const list = baseProducts.filter((p) => {
      if (collectionSlug && selectedDepartment !== 'all' && p.category !== selectedDepartment) {
        return false;
      }
      if (!collectionSlug && selectedStoreCategory !== 'all' && (p.storeCategory || 'other') !== selectedStoreCategory) {
        return false;
      }
      if (selectedSeason !== 'all' && (p.season || '') !== selectedSeason) {
        return false;
      }
      if (onlyDiscounted && calculateDiscountPercent(p.regularPrice, p.salePrice) <= 0) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.fabricNote.toLowerCase().includes(q) ||
        p.collectionTag.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.material || '').toLowerCase().includes(q) ||
        (p.subcategory || '').toLowerCase().includes(q) ||
        (p.productType || '').toLowerCase().includes(q) ||
        (p.features || []).some((f) => f.toLowerCase().includes(q)) ||
        p.colors.some((c) => c.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      const aPrice = calculateDiscountPercent(a.regularPrice, a.salePrice) > 0 ? a.salePrice : a.regularPrice;
      const bPrice = calculateDiscountPercent(b.regularPrice, b.salePrice) > 0 ? b.salePrice : b.regularPrice;
      if (sortBy === 'price_asc') return aPrice - bPrice;
      if (sortBy === 'price_desc') return bPrice - aPrice;
      if (sortBy === 'discount') {
        return (
          calculateDiscountPercent(b.regularPrice, b.salePrice) -
          calculateDiscountPercent(a.regularPrice, a.salePrice)
        );
      }
      return (b.updatedAtMs || 0) - (a.updatedAtMs || 0);
    });
    return sorted;
  }, [
    baseProducts,
    collectionSlug,
    selectedDepartment,
    selectedStoreCategory,
    selectedSeason,
    onlyDiscounted,
    searchTerm,
    sortBy,
  ]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);
  const hasMore = filteredProducts.length > visibleCount;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header & Breadcrumb */}
      <div className="border-b border-slate-200 pb-6 space-y-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A5F] hover:text-[#C81E2B] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Marketplace</span>
        </button>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-3xl sm:text-4xl font-serif-heading font-bold text-[#0F1115]">
              {headingTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
              {headingDescription}
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500 font-tabular shrink-0">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'listing' : 'listings'}
          </span>
        </div>
      </div>

      {/* Filters & Sort Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter by title, fabric, color, or style..."
            className="w-full min-h-[42px] pl-9 pr-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md focus:outline-hidden focus:border-[#0F1115]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {collectionSlug ? (
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              aria-label="Filter by department"
              className="min-h-[42px] px-3 text-xs font-semibold bg-[#F8F9FB] border border-slate-300 rounded-md text-[#0F1115]"
            >
              <option value="all">All Departments</option>
              <option value="women">Women</option>
              <option value="men">Men</option>
              <option value="children">Children</option>
              <option value="fabrics">Fabrics</option>
            </select>
          ) : (
            <select
              value={selectedStoreCategory}
              onChange={(e) => setSelectedStoreCategory(e.target.value)}
              aria-label="Filter by category"
              className="min-h-[42px] px-3 text-xs font-semibold bg-[#F8F9FB] border border-slate-300 rounded-md text-[#0F1115]"
            >
              <option value="all">All Categories</option>
              {allCategories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={selectedSeason}
            onChange={(e) => setSelectedSeason(e.target.value)}
            aria-label="Filter by season"
            className="min-h-[42px] px-3 text-xs font-semibold bg-[#F8F9FB] border border-slate-300 rounded-md text-[#0F1115]"
          >
            <option value="all">All Seasons</option>
            <option value="Summer">Summer</option>
            <option value="Winter">Winter</option>
            <option value="All Season">Year-Round</option>
          </select>

          <button
            type="button"
            onClick={() => setOnlyDiscounted((prev) => !prev)}
            className={`min-h-[42px] px-3.5 text-xs font-semibold rounded-md border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              onlyDiscounted
                ? 'bg-[#C81E2B] text-white border-[#C81E2B]'
                : 'bg-[#F8F9FB] text-[#0F1115] border-slate-300 hover:border-[#0F1115]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>On Sale</span>
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort products"
            className="min-h-[42px] px-3 text-xs font-semibold bg-[#F8F9FB] border border-slate-300 rounded-md text-[#0F1115]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Biggest Discount</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse">
              <div className="aspect-[4/5] bg-slate-200" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-20 bg-slate-200 rounded" />
                <div className="h-4 w-full bg-slate-200 rounded" />
                <div className="h-10 w-full bg-slate-200 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : displayedProducts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center space-y-3">
          <h2 className="text-xl font-serif-heading font-bold text-[#0F1115]">
            {baseProducts.length === 0 ? 'New Apparel Additions Coming Soon.' : 'No matching items found.'}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {baseProducts.length === 0
              ? 'No published items have been added to this section yet. Explore our other departments or browse Fabric Guides.'
              : 'Try adjusting your search query or clearing the active filters.'}
          </p>
          {(searchTerm || onlyDiscounted || selectedDepartment !== 'all' || selectedStoreCategory !== 'all' || selectedSeason !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setOnlyDiscounted(false);
                setSelectedDepartment('all');
                setSelectedStoreCategory('all');
                setSelectedSeason('all');
              }}
              className="mt-2 min-h-[40px] px-4 py-2 bg-[#0F1115] text-white text-xs font-semibold rounded-md hover:bg-[#C81E2B] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onNavigate={onNavigate}
                storeCategories={allCategories}
              />
            ))}
          </div>

          {hasMore && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 12)}
                className="min-h-[44px] px-7 py-2.5 bg-white hover:bg-[#0F1115] text-[#0F1115] hover:text-white border border-[#0F1115] text-xs font-semibold uppercase tracking-wider rounded-md transition-colors cursor-pointer"
              >
                Load More Items ({filteredProducts.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
