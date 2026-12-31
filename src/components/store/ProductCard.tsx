import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Product, StoreCategoryItem } from '../../types';
import {
  CATEGORY_LABELS,
  calculateDiscountPercent,
  formatCurrencyPrice,
  getStoreCategoryLabel,
} from '../../utils/storeHelpers';

interface ProductCardProps {
  product: Product;
  onNavigate: (view: string, idOrSlug?: string) => void;
  storeCategories?: StoreCategoryItem[];
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onNavigate,
  storeCategories,
}) => {
  const discount = calculateDiscountPercent(product.regularPrice, product.salePrice);
  const activePrice = discount > 0 ? product.salePrice : product.regularPrice;
  const formattedActive = formatCurrencyPrice(activePrice, product.currency);
  const formattedRegular = formatCurrencyPrice(product.regularPrice, product.currency);
  const departmentLabel = CATEGORY_LABELS[product.category] || 'Apparel';
  const categoryLabel = getStoreCategoryLabel(product.storeCategory, storeCategories);

  const openDetails = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    onNavigate('product', product.slug);
  };

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:border-[#0F1115] hover:shadow-lg">
      {/* Main Product Image */}
      <a
        href={`/product/${product.slug}`}
        onClick={openDetails}
        className="relative aspect-[4/5] w-full bg-slate-100 overflow-hidden block"
      >
        {product.primaryImage ? (
          <img
            src={product.primaryImage}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 font-medium px-4 text-center">
            No image available
          </div>
        )}
        {discount > 0 && (
          <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#C81E2B] text-white text-[11px] font-bold tracking-wide rounded-sm font-tabular shadow-xs">
            -{discount}%
          </span>
        )}
      </a>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider">
          <span className="text-[#1E3A5F] truncate">
            {departmentLabel}
            {product.subcategory
              ? ` · ${product.subcategory}`
              : categoryLabel && categoryLabel.toLowerCase() !== 'other'
                ? ` · ${categoryLabel}`
                : ''}
          </span>
        </div>

        <a
          href={`/product/${product.slug}`}
          onClick={openDetails}
          className="font-sans-display font-bold text-[15px] sm:text-base text-[#0F1115] leading-snug line-clamp-2 group-hover:text-[#C81E2B] transition-colors"
        >
          {product.name}
        </a>

        {/* Pricing Row (original price strikethrough only when strictly higher than selling price) */}
        <div className="mt-auto pt-1 space-y-3">
          <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 font-tabular">
            <span className="text-lg font-bold text-[#0F1115]">
              {formattedActive}
            </span>
            {discount > 0 && (
              <>
                <span className="text-xs text-slate-400 line-through">
                  {formattedRegular}
                </span>
                <span className="text-xs font-bold text-[#C81E2B]">
                  {discount}% OFF
                </span>
              </>
            )}
          </div>

          <a
            href={`/product/${product.slug}`}
            onClick={openDetails}
            className="w-full min-h-[42px] px-4 py-2 bg-[#0F1115] hover:bg-[#C81E2B] text-white text-xs font-semibold uppercase tracking-wider rounded-md inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>View Product</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
};
