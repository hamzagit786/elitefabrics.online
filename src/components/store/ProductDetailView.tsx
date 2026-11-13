import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Shirt,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { Product, ProductImageItem } from '../../types';
import { fetchProductImages, fetchPublishedProductBySlug } from '../../services/productService';
import {
  AVAILABILITY_LABELS,
  CATEGORY_LABELS,
  calculateDiscountPercent,
  formatCurrencyPrice,
  isValidAmazonAffiliateUrl,
} from '../../utils/storeHelpers';
import { updateDocumentSEO } from '../../utils/seo';
import { ProductCard } from './ProductCard';

interface ProductDetailViewProps {
  slug: string;
  products: Product[];
  isLoadingProducts: boolean;
  onNavigate: (view: string, idOrSlug?: string) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  slug,
  products,
  isLoadingProducts,
  onNavigate,
}) => {
  const catalogMatch = useMemo(
    () => products.find((p) => p.slug === slug) || null,
    [products, slug]
  );

  const [fetchedProduct, setFetchedProduct] = useState<Product | null>(null);
  const [lookingUpSlug, setLookingUpSlug] = useState(false);
  const [galleryImages, setGalleryImages] = useState<ProductImageItem[]>([]);
  const [loadingImages, setLoadingImages] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [failedSrcs, setFailedSrcs] = useState<Set<string>>(new Set());

  const product = catalogMatch || fetchedProduct;

  useEffect(() => {
    setActiveIndex(0);
    setGalleryImages([]);
    setFailedSrcs(new Set());
    if (catalogMatch) {
      setFetchedProduct(null);
      return;
    }
    if (!slug) return;
    let cancelled = false;
    setLookingUpSlug(true);
    fetchPublishedProductBySlug(slug)
      .then((res) => {
        if (!cancelled) setFetchedProduct(res);
      })
      .catch(() => {
        if (!cancelled) setFetchedProduct(null);
      })
      .finally(() => {
        if (!cancelled) setLookingUpSlug(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, catalogMatch]);

  useEffect(() => {
    if (!product) return;
    setSelectedColor(product.colors[0] || '');
    setSelectedSize(product.sizes[0] || '');

    let cancelled = false;
    setLoadingImages(true);
    fetchProductImages(product.id, false)
      .then((imgs) => {
        if (!cancelled) {
          setGalleryImages(imgs);
          setActiveIndex(0);
        }
      })
      .catch(() => {
        if (!cancelled) setGalleryImages([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingImages(false);
      });

    return () => {
      cancelled = true;
    };
  }, [product?.id]);

  // Dynamic Product SEO & Schema.org Offer markup
  useEffect(() => {
    if (!product) {
      if (!isLoadingProducts && !lookingUpSlug) {
        updateDocumentSEO({
          title: 'Product Not Found | Elite Fabrics',
          description: 'The requested outfit listing could not be found on Elite Fabrics.',
          canonicalUrl: `https://elitefabrics.online/product/${slug}`,
          noindex: true,
        });
      }
      return;
    }
    const baseUrl = 'https://elitefabrics.online';
    const pageUrl = `${baseUrl}/product/${product.slug}`;
    const discount = calculateDiscountPercent(product.regularPrice, product.salePrice);
    const activePrice = discount > 0 ? product.salePrice : product.regularPrice;

    const schemaAvailability =
      product.availability === 'out_of_stock'
        ? 'https://schema.org/OutOfStock'
        : 'https://schema.org/InStock';

    const imageList =
      galleryImages.length > 0
        ? galleryImages.map((img) => img.url).filter((u) => u.startsWith('https://'))
        : product.primaryImage.startsWith('https://')
          ? [product.primaryImage]
          : [];

    updateDocumentSEO({
      title: product.seoTitle || `${product.name} | Elite Fabrics`,
      description:
        product.metaDescription || product.description.slice(0, 158),
      canonicalUrl: pageUrl,
      ogType: 'product',
      ogImage: imageList[0] || undefined,
      schema: [
        {
          '@type': 'Product',
          name: product.name,
          description: product.description,
          category: CATEGORY_LABELS[product.category],
          ...(imageList.length > 0 ? { image: imageList } : {}),
          offers: {
            '@type': 'Offer',
            url: pageUrl,
            priceCurrency: product.currency,
            price: String(activePrice),
            availability: schemaAvailability,
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: CATEGORY_LABELS[product.category],
              item: `${baseUrl}/${product.category}`,
            },
            { '@type': 'ListItem', position: 3, name: product.name, item: pageUrl },
          ],
        },
      ],
    });
  }, [product, galleryImages, isLoadingProducts, lookingUpSlug, slug]);

  if ((isLoadingProducts || lookingUpSlug) && !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 aspect-[4/3] bg-[#EFE9DF] rounded-xl animate-pulse" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-8 w-3/4 bg-[#EFE9DF] rounded animate-pulse" />
            <div className="h-6 w-1/3 bg-[#EFE9DF] rounded animate-pulse" />
            <div className="h-32 w-full bg-[#EFE9DF] rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-5">
        <h1 className="text-3xl font-serif-heading font-bold text-[#1C1C1C]">
          Product Not Found
        </h1>
        <p className="text-sm sm:text-base text-[#5C554B] leading-relaxed">
          This listing may have been unpublished or moved. Explore our Men&apos;s, Women&apos;s, and Children&apos;s collections or return to the Elite Fabrics storefront.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-5 py-2.5 min-h-[44px] bg-[#1C1C1C] text-white text-xs font-semibold rounded-md cursor-pointer"
          >
            Back to Storefront
          </button>
          <button
            type="button"
            onClick={() => onNavigate('women')}
            className="px-5 py-2.5 min-h-[44px] bg-white border border-[#D9D1C5] text-[#1C1C1C] text-xs font-semibold rounded-md cursor-pointer"
          >
            Browse Women
          </button>
          <button
            type="button"
            onClick={() => onNavigate('men')}
            className="px-5 py-2.5 min-h-[44px] bg-white border border-[#D9D1C5] text-[#1C1C1C] text-xs font-semibold rounded-md cursor-pointer"
          >
            Browse Men
          </button>
        </div>
      </div>
    );
  }

  const displayImages =
    galleryImages.length > 0
      ? galleryImages
      : product.primaryImage
        ? [
            {
              id: 'primary',
              productId: product.id,
              published: product.published,
              order: 0,
              isPrimary: true,
              sourceType: product.primaryImage.startsWith('https://') ? ('url' as const) : ('upload' as const),
              url: product.primaryImage,
              alt: product.name,
              ownerUid: product.ownerUid,
            },
          ]
        : [];

  const safeIndex = Math.min(activeIndex, Math.max(0, displayImages.length - 1));
  const currentImage = displayImages[safeIndex];

  const discount = calculateDiscountPercent(product.regularPrice, product.salePrice);
  const hasDiscount = discount > 0 && product.salePrice < product.regularPrice;
  const activePrice = hasDiscount ? product.salePrice : product.regularPrice;
  const hasValidAffiliate =
    isValidAmazonAffiliateUrl(product.affiliateUrl) && product.availability !== 'out_of_stock';

  const relatedProducts = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  const paragraphs = product.description
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-16 pb-24 md:pb-12">
      {/* Breadcrumb Navigation */}
      <nav className="text-xs text-[#6B655C] flex flex-wrap items-center gap-2" aria-label="Breadcrumb">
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
        <a
          href={`/${product.category}`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(product.category);
          }}
          className="hover:text-[#1C1C1C]"
        >
          {CATEGORY_LABELS[product.category]}
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-[#1C1C1C] font-semibold truncate max-w-[260px] sm:max-w-md">
          {product.name}
        </span>
      </nav>

      {/* Main Contiguous Split: Sticky Gallery + Sticky Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Multi-Image Gallery (5+ images cleanly supported) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/3] bg-white border border-[#E6E0D7] rounded-xl overflow-hidden">
            {currentImage && !failedSrcs.has(currentImage.url) ? (
              <img
                src={currentImage.url}
                alt={currentImage.alt || product.name}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedSrcs((prev) => new Set(prev).add(currentImage.url))
                }
                className="w-full h-full object-contain bg-[#FAF8F5]"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#F5F1EA] text-[#7A7266] p-8">
                <Shirt className="w-12 h-12 mb-3 text-[#9E472A]/70" />
                <span className="text-sm font-medium">{product.name}</span>
              </div>
            )}

            {displayImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) =>
                      prev === 0 ? displayImages.length - 1 : prev - 1
                    )
                  }
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white border border-[#D9D1C5] text-[#1C1C1C] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev + 1) % displayImages.length)
                  }
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white border border-[#D9D1C5] text-[#1C1C1C] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {displayImages.length > 1 && (
              <div className="absolute bottom-3 right-3 px-2.5 py-1 bg-[#1C1C1C]/80 text-white text-xs font-tabular rounded">
                {safeIndex + 1} / {displayImages.length}
              </div>
            )}
          </div>

          {/* Thumbnail Matrix */}
          {(displayImages.length > 1 || loadingImages) && (
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5">
              {displayImages.map((img, idx) => (
                <button
                  key={img.id || idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`aspect-square rounded-lg overflow-hidden border-2 transition-all bg-[#FAF8F5] cursor-pointer ${
                    idx === safeIndex
                      ? 'border-[#9E472A]'
                      : 'border-[#E6E0D7] opacity-80 hover:opacity-100'
                  }`}
                  aria-label={`View photo ${idx + 1}`}
                >
                  {!failedSrcs.has(img.url) ? (
                    <img
                      src={img.url}
                      alt={img.alt || `${product.name} thumbnail ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedSrcs((prev) => new Set(prev).add(img.url))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#9E472A]">
                      <Shirt className="w-5 h-5" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase & Specification Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E6E0D7] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs text-[#6B655C]">
              <span className="font-semibold text-[#9E472A]">
                {CATEGORY_LABELS[product.category]}
              </span>
              {product.collectionTag && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{product.collectionTag}</span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-serif-heading font-bold text-[#1C1C1C] leading-snug">
              {product.name}
            </h1>
          </div>

          {/* Pricing & Automatic Discount Display */}
          <div className="py-4 border-y border-[#F0EAE0] space-y-1.5 font-tabular">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold text-[#1C1C1C]">
                {formatCurrencyPrice(activePrice, product.currency)}
              </span>

              {hasDiscount && (
                <>
                  <span className="text-base text-[#7A7266] line-through">
                    {formatCurrencyPrice(product.regularPrice, product.currency)}
                  </span>
                  <span className="text-sm font-semibold text-[#9E472A]">
                    Save {discount}%
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[#5C554B]">
              <span
                className={`font-semibold ${
                  product.availability === 'out_of_stock'
                    ? 'text-[#8C3D26]'
                    : 'text-[#2E6B47]'
                }`}
              >
                {AVAILABILITY_LABELS[product.availability]}
              </span>
              <span aria-hidden="true">·</span>
              <span>Currency: {product.currency}</span>
            </div>
          </div>

          {/* Available Colours */}
          {product.colors.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[#524B42]">
                  Available Colours
                </span>
                {selectedColor && (
                  <span className="text-[#1C1C1C] font-medium">{selectedColor}</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`px-3 py-1.5 min-h-[38px] text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      selectedColor === color
                        ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]'
                        : 'bg-[#FAF8F5] text-[#1C1C1C] border-[#D9D1C5] hover:border-[#1C1C1C]'
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Available Sizes */}
          {product.sizes.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[#524B42]">
                  Available Sizes
                </span>
                {selectedSize && (
                  <span className="text-[#1C1C1C] font-medium">{selectedSize}</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`px-3.5 py-1.5 min-h-[38px] text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      selectedSize === size
                        ? 'bg-[#1C1C1C] text-white border-[#1C1C1C]'
                        : 'bg-[#FAF8F5] text-[#1C1C1C] border-[#D9D1C5] hover:border-[#1C1C1C]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Primary Affiliate Buy Button */}
          <div className="space-y-3 pt-1">
            {hasValidAffiliate ? (
              <a
                href={product.affiliateUrl}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 bg-[#1C1C1C] hover:bg-[#9E472A] text-white text-sm font-semibold rounded-md transition-colors"
              >
                <span>Shop Now</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            ) : (
              <div className="w-full min-h-[48px] px-4 py-3 bg-[#F4EFEA] border border-[#DFD7CA] rounded-md text-center text-xs font-medium text-[#5C554B]">
                {product.availability === 'out_of_stock'
                  ? 'Currently out of stock.'
                  : 'Retail link is currently unavailable for this item.'}
              </div>
            )}

            {/* Required Amazon Affiliate Disclosure */}
            <div className="p-3.5 bg-[#FAF8F5] border border-[#E6E0D7] rounded-lg text-xs text-[#5C554B] leading-relaxed flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#9E472A] shrink-0 mt-0.5" />
              <div>
                <span>
                  As an Amazon Associate, Elite Fabrics earns from qualifying purchases. Clicking <strong>Shop Now</strong> opens the merchant listing on Amazon in a new window.{' '}
                </span>
                <a
                  href="/affiliate-disclosure"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('affiliate-disclosure');
                  }}
                  className="text-[#9E472A] underline font-medium"
                >
                  Full Disclosure
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Narrative Description & Textile Fabric Guidance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-[#E6E0D7] pt-10">
        <div className="lg:col-span-8 space-y-4">
          <h2 className="text-2xl font-serif-heading font-bold text-[#1C1C1C]">
            Product Overview &amp; Details
          </h2>
          <div className="space-y-3 text-sm sm:text-base text-[#3E3A34] leading-relaxed">
            {paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          {product.fabricNote && (
            <div className="bg-white border border-[#E6E0D7] rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#9E472A]">
                Material &amp; Textile Note
              </h3>
              <p className="text-sm text-[#4A453E] leading-relaxed">{product.fabricNote}</p>
            </div>
          )}

          <div className="bg-white border border-[#E6E0D7] rounded-xl p-5 space-y-3">
            <h3 className="text-base font-serif-heading font-bold text-[#1C1C1C]">
              Learn About Fabric Properties
            </h3>
            <p className="text-xs text-[#5C554B] leading-relaxed">
              Check garment weave structure, breathability ratings, and safe washing temperatures in our Textile Library.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href="/fabrics"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('fabrics');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#9E472A] hover:underline"
              >
                <span>Fabric Library</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
              <span aria-hidden="true" className="text-[#C7BFAE]">·</span>
              <a
                href="/care"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('care');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#9E472A] hover:underline"
              >
                <span>Garment Care Guide</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Same-Category Related Products (Excluded current item) */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6 border-t border-[#E6E0D7] pt-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9E472A]">
                More in {CATEGORY_LABELS[product.category]}
              </p>
              <h2 className="text-2xl font-serif-heading font-bold text-[#1C1C1C] mt-1">
                Related Products
              </h2>
            </div>
            <a
              href={`/${product.category}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(product.category);
              }}
              className="text-xs font-semibold text-[#9E472A] hover:underline"
            >
              View All {CATEGORY_LABELS[product.category]} &rarr;
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} onNavigate={onNavigate} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Compact Bottom Buy Bar (< 64px height, respecting 15% mobile sticky cap) */}
      {hasValidAffiliate && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E6E0D7] px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0 font-tabular">
            <p className="text-xs text-[#6B655C] truncate">{product.name}</p>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold text-[#1C1C1C]">
                {formatCurrencyPrice(activePrice, product.currency)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-[#9E472A] font-semibold">
                  {discount}% OFF
                </span>
              )}
            </div>
          </div>
          <a
            href={product.affiliateUrl}
            target="_blank"
            rel="sponsored noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 bg-[#1C1C1C] text-white text-xs font-semibold rounded-md shrink-0 whitespace-nowrap"
          >
            <span>Shop Now</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
};
