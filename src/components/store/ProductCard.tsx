import React, { useState } from 'react';
import { ExternalLink, Shirt } from 'lucide-react';
import { Product } from '../../types';
import {
  AVAILABILITY_LABELS,
  CATEGORY_LABELS,
  calculateDiscountPercent,
  formatCurrencyPrice,
  isValidAmazonAffiliateUrl,
} from '../../utils/storeHelpers';

interface ProductCardProps {
  product: Product;
  onNavigate: (view: string, idOrSlug?: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onNavigate }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const discount = calculateDiscountPercent(product.regularPrice, product.salePrice);
  const hasDiscount = discount > 0 && product.salePrice < product.regularPrice;
  const activePrice = hasDiscount ? product.salePrice : product.regularPrice;
  const hasValidAffiliate =
    isValidAmazonAffiliateUrl(product.affiliateUrl) && product.availability !== 'out_of_stock';

  const openDetail = (e: React.MouseEvent) => {
    e.preventDefault();
    onNavigate('product', product.slug);
  };

  return (
    <article className="bg-white border border-[#E6E0D7] rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div>
        {/* Product Image Container */}
        <a
          href={`/product/${product.slug}`}
          onClick={openDetail}
          className="block relative aspect-[4/3] bg-[#F5F1EA] overflow-hidden"
        >
          {product.primaryImage && !imgFailed ? (
            <img
              src={product.primaryImage}
              alt={product.name}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 hover:scale-103"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F7F3EC] to-[#EBE3D6] text-[#7A7266] p-4 text-center">
              <Shirt className="w-8 h-8 mb-2 text-[#9E472A]/70" />
              <span className="text-xs font-medium line-clamp-1">{product.name}</span>
            </div>
          )}
        </a>

        {/* Clean Metadata & Title */}
        <div className="p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs text-[#6B655C]">
            <span>{CATEGORY_LABELS[product.category]}</span>
            {product.collectionTag && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[140px]">{product.collectionTag}</span>
              </>
            )}
          </div>

          <h3 className="text-base sm:text-lg font-serif-heading font-bold text-[#1C1C1C] leading-snug line-clamp-2">
            <a
              href={`/product/${product.slug}`}
              onClick={openDetail}
              className="hover:text-[#9E472A] transition-colors"
            >
              {product.name}
            </a>
          </h3>

          {/* Pricing Block */}
          <div className="pt-1 flex flex-wrap items-baseline gap-2 font-tabular">
            <span className="text-lg font-bold text-[#1C1C1C]">
              {formatCurrencyPrice(activePrice, product.currency)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-xs text-[#7A7266] line-through">
                  {formatCurrencyPrice(product.regularPrice, product.currency)}
                </span>
                <span className="text-xs font-semibold text-[#9E472A]">
                  {discount}% OFF
                </span>
              </>
            )}
          </div>

          {/* Availability & Option Count */}
          <div className="flex items-center gap-2 text-xs text-[#6B655C]">
            <span className={product.availability === 'out_of_stock' ? 'text-[#8C3D26] font-medium' : ''}>
              {AVAILABILITY_LABELS[product.availability]}
            </span>
            {product.colors.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{product.colors.length} {product.colors.length === 1 ? 'colour' : 'colours'}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2 flex items-center gap-2 border-t border-[#F4EFE8]">
        <a
          href={`/product/${product.slug}`}
          onClick={openDetail}
          className="flex-1 inline-flex items-center justify-center min-h-[42px] px-3 py-2 text-xs font-semibold text-[#1C1C1C] bg-[#FAF8F5] hover:bg-[#EFE9DF] border border-[#D9D1C5] rounded-md transition-colors whitespace-nowrap"
        >
          View Details
        </a>

        {hasValidAffiliate && (
          <a
            href={product.affiliateUrl}
            target="_blank"
            rel="sponsored noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 text-xs font-semibold text-white bg-[#1C1C1C] hover:bg-[#9E472A] rounded-md transition-colors whitespace-nowrap"
          >
            <span>Shop Now</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </article>
  );
};
