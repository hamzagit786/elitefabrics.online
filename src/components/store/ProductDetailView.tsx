import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Info,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { Product, ProductImageItem, StoreCategoryItem } from '../../types';
import {
  fetchProductImages,
  fetchPublishedProductBySlug,
} from '../../services/productService';
import {
  AVAILABILITY_LABELS,
  CATEGORY_LABELS,
  calculateDiscountPercent,
  formatCurrencyPrice,
  getSafeVideoEmbed,
  getStoreCategoryLabel,
  isValidAmazonAffiliateUrl,
} from '../../utils/storeHelpers';
import { updateDocumentSEO } from '../../utils/seo';
import { ProductCard } from './ProductCard';

interface ProductDetailViewProps {
  slug: string;
  products: Product[];
  storeCategories?: StoreCategoryItem[];
  onNavigate: (view: string, idOrSlug?: string) => void;
}

type GalleryMedia =
  | { kind: 'image'; id: string; url: string; alt: string }
  | { kind: 'video'; id: string; url: string };

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  slug,
  products,
  storeCategories,
  onNavigate,
}) => {
  const [directProduct, setDirectProduct] = useState<Product | null>(null);
  const [fetchingProduct, setFetchingProduct] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [images, setImages] = useState<ProductImageItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const catalogProduct = useMemo(
    () => products.find((p) => p.slug === slug) || null,
    [products, slug]
  );

  const product = catalogProduct || directProduct;

  useEffect(() => {
    setActiveIndex(0);
    setNotFound(false);

    if (catalogProduct) {
      setDirectProduct(null);
      return;
    }

    let cancelled = false;
    setFetchingProduct(true);
    fetchPublishedProductBySlug(slug)
      .then((found) => {
        if (cancelled) return;
        if (found) {
          setDirectProduct(found);
        } else {
          setNotFound(true);
        }
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setFetchingProduct(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, catalogProduct]);

  useEffect(() => {
    if (!product) return;
    let cancelled = false;
    fetchProductImages(product.id, false)
      .then((imgs) => {
        if (!cancelled) setImages(imgs);
      })
      .catch(() => {
        if (!cancelled) setImages([]);
      });
    return () => {
      cancelled = true;
    };
  }, [product?.id]);

  useEffect(() => {
    const baseUrl = 'https://elitefabrics.online';
    if (notFound) {
      updateDocumentSEO({
        title: 'Product Not Found | Elite Fabrics',
        description: 'This apparel listing is no longer available.',
        canonicalUrl: `${baseUrl}/product/${slug}`,
        noindex: true,
      });
      return;
    }
    if (!product) return;

    const seoTitle = product.seoTitle || `${product.name} | Elite Fabrics`;
    const seoDesc =
      product.metaDescription ||
      product.description.slice(0, 155);

    const discountVal = calculateDiscountPercent(product.regularPrice, product.salePrice);
    const activeVal = discountVal > 0 ? product.salePrice : product.regularPrice;
    const canonicalProductUrl = `${baseUrl}/product/${product.slug}`;
    const deptUrl =
      product.category === 'fabrics'
        ? `${baseUrl}/collections/fabrics`
        : `${baseUrl}/${product.category}`;
    const schemaAvailability =
      product.availability === 'out_of_stock'
        ? 'https://schema.org/OutOfStock'
        : 'https://schema.org/InStock';

    const productSchema: Record<string, any> = {
      '@type': 'Product',
      name: product.name,
      description: product.description.slice(0, 500),
      url: canonicalProductUrl,
      category: CATEGORY_LABELS[product.category],
      offers: {
        '@type': 'Offer',
        url: canonicalProductUrl,
        priceCurrency: product.currency || 'USD',
        price: activeVal > 0 ? Number(activeVal.toFixed(2)) : undefined,
        availability: schemaAvailability,
      },
    };
    if (product.primaryImage?.startsWith('https://')) {
      productSchema.image = [product.primaryImage];
    }
    if (product.brand) {
      productSchema.brand = { '@type': 'Brand', name: product.brand };
    }
    if (product.material) {
      productSchema.material = product.material;
    }

    const breadcrumbSchema = {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: CATEGORY_LABELS[product.category], item: deptUrl },
        { '@type': 'ListItem', position: 3, name: product.name, item: canonicalProductUrl },
      ],
    };

    updateDocumentSEO({
      title: seoTitle,
      description: seoDesc,
      canonicalUrl: canonicalProductUrl,
      ogType: 'product',
      ogImage: product.primaryImage?.startsWith('https://') ? product.primaryImage : undefined,
      schema: [productSchema, breadcrumbSchema],
    });
  }, [product, notFound, slug]);

  const videoEmbed = useMemo(
    () => getSafeVideoEmbed(product?.videoUrl),
    [product?.videoUrl]
  );

  const galleryItems: GalleryMedia[] = useMemo(() => {
    const media: GalleryMedia[] = [];
    if (images.length > 0) {
      images.forEach((img) => {
        media.push({ kind: 'image', id: img.id, url: img.url, alt: img.alt || product?.name || 'Product image' });
      });
    } else if (product?.primaryImage) {
      media.push({ kind: 'image', id: 'primary', url: product.primaryImage, alt: product.name });
    }
    if (videoEmbed && product?.videoUrl) {
      media.push({ kind: 'video', id: 'product-video', url: product.videoUrl });
    }
    return media;
  }, [images, product, videoEmbed]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const sameStoreCategory = products.filter(
      (p) =>
        p.id !== product.id &&
        (p.storeCategory || 'other') === (product.storeCategory || 'other')
    );
    if (sameStoreCategory.length >= 4) return sameStoreCategory.slice(0, 4);
    const sameDepartment = products.filter(
      (p) =>
        p.id !== product.id &&
        p.category === product.category &&
        !sameStoreCategory.some((s) => s.id === p.id)
    );
    return [...sameStoreCategory, ...sameDepartment].slice(0, 4);
  }, [products, product]);

  if (fetchingProduct && !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-6 aspect-[4/5] bg-slate-200 rounded-xl" />
          <div className="lg:col-span-6 space-y-4 pt-4">
            <div className="h-4 w-32 bg-slate-200 rounded" />
            <div className="h-10 w-3/4 bg-slate-200 rounded" />
            <div className="h-8 w-40 bg-slate-200 rounded" />
            <div className="h-24 w-full bg-slate-200 rounded" />
            <div className="h-12 w-full bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-4">
        <h1 className="text-3xl font-serif-heading font-bold text-[#0F1115]">
          Product Not Found
        </h1>
        <p className="text-sm text-slate-600">
          This listing may have been unpublished or moved. Browse our active marketplace departments below.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="min-h-[42px] px-5 py-2 bg-[#0F1115] hover:bg-[#C81E2B] text-white text-xs font-semibold uppercase tracking-wider rounded-md transition-colors cursor-pointer"
          >
            Back to Storefront
          </button>
          <button
            type="button"
            onClick={() => onNavigate('fabric-guides')}
            className="min-h-[42px] px-5 py-2 bg-white border border-slate-300 text-[#0F1115] text-xs font-semibold uppercase tracking-wider rounded-md hover:border-[#0F1115] transition-colors cursor-pointer"
          >
            Fabric Guides
          </button>
        </div>
      </div>
    );
  }

  const discount = calculateDiscountPercent(product.regularPrice, product.salePrice);
  const activePrice = discount > 0 ? product.salePrice : product.regularPrice;
  const formattedActive = formatCurrencyPrice(activePrice, product.currency);
  const formattedRegular = formatCurrencyPrice(product.regularPrice, product.currency);
  const hasValidAffiliate = isValidAmazonAffiliateUrl(product.affiliateUrl);
  const categoryLabel = getStoreCategoryLabel(product.storeCategory, storeCategories);
  const departmentLabel = CATEGORY_LABELS[product.category];
  const currentMedia = galleryItems[activeIndex] || galleryItems[0];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? galleryItems.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === galleryItems.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-16">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-500" aria-label="Breadcrumb">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-1 font-semibold text-[#1E3A5F] hover:text-[#C81E2B] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Home</span>
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() =>
            product.category === 'fabrics'
              ? onNavigate('collection', 'fabrics')
              : onNavigate(product.category)
          }
          className="hover:text-[#0F1115] cursor-pointer"
        >
          {departmentLabel}
        </button>
        {product.storeCategory && product.storeCategory !== product.category && (
          <>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onNavigate('collection', product.storeCategory)}
              className="hover:text-[#0F1115] cursor-pointer"
            >
              {categoryLabel}
            </button>
          </>
        )}
        {product.subcategory && (
          <>
            <span aria-hidden="true">/</span>
            <span className="text-slate-600">{product.subcategory}</span>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="text-[#0F1115] font-medium truncate max-w-[260px]">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Left Column: Gallery + Optional Video */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-[4/5] bg-white border border-slate-200 rounded-xl overflow-hidden">
            {currentMedia?.kind === 'video' && videoEmbed ? (
              videoEmbed.kind === 'iframe' ? (
                <iframe
                  src={videoEmbed.src}
                  title={`${product.name} video`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : videoEmbed.kind === 'video' ? (
                <video
                  src={videoEmbed.src}
                  controls
                  playsInline
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#0F1115] text-white">
                  <Play className="w-10 h-10 text-[#C81E2B]" />
                  <p className="text-sm text-slate-200">Open the external product video preview in a new tab.</p>
                  <a
                    href={videoEmbed.src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-semibold rounded-md inline-flex items-center gap-1.5"
                  >
                    <span>Watch Video</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )
            ) : currentMedia?.kind === 'image' ? (
              <img
                src={currentMedia.url}
                alt={currentMedia.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm text-slate-400">
                No image available
              </div>
            )}

            {discount > 0 && currentMedia?.kind !== 'video' && (
              <span className="absolute top-4 left-4 px-3 py-1 bg-[#C81E2B] text-white text-xs font-bold uppercase tracking-wider rounded-sm font-tabular shadow-sm">
                Save {discount}%
              </span>
            )}

            {galleryItems.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous media"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#0F1115] border border-slate-300 flex items-center justify-center shadow cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next media"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#0F1115] border border-slate-300 flex items-center justify-center shadow cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnails */}
          {galleryItems.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {galleryItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={item.kind === 'video' ? 'View product video' : `View image ${idx + 1}`}
                  className={`relative w-16 h-20 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-colors ${
                    idx === activeIndex ? 'border-[#C81E2B]' : 'border-slate-200 hover:border-[#0F1115]'
                  }`}
                >
                  {item.kind === 'video' ? (
                    <div className="w-full h-full bg-[#0F1115] text-white flex flex-col items-center justify-center gap-1">
                      <Play className="w-4 h-4 text-[#E0313F]" />
                      <span className="text-[9px] font-bold uppercase tracking-wider">Video</span>
                    </div>
                  ) : (
                    <img
                      src={item.url}
                      alt={item.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Product Info & Shop Now */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-slate-200 pb-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
              <span className="text-[#1E3A5F]">{departmentLabel}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-slate-600">{categoryLabel}</span>
              {product.collectionTag && (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-[#C81E2B]">{product.collectionTag}</span>
                </>
              )}
            </div>

            {product.brand && (
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#C81E2B]">
                {product.brand}
              </p>
            )}

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif-heading font-bold text-[#0F1115] leading-tight">
              {product.name}
            </h1>

            <p className="text-xs font-medium text-slate-500">
              Availability: <span className="text-[#0F1115] font-semibold">{AVAILABILITY_LABELS[product.availability]}</span>
            </p>
          </div>

          {/* Pricing Block */}
          <div className="space-y-1.5">
            <div className="flex items-baseline flex-wrap gap-3 font-tabular">
              <span className="text-3xl sm:text-4xl font-bold text-[#0F1115]">
                {formattedActive}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-lg text-slate-400 line-through">
                    {formattedRegular}
                  </span>
                  <span className="px-2.5 py-0.5 bg-[#C81E2B] text-white text-xs font-bold rounded-sm">
                    {discount}% OFF
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#1E3A5F] shrink-0" />
              <span>
                Price entered manually{product.priceVerifiedDate ? ` (last verified ${product.priceVerifiedDate})` : ''}. Confirm final price and availability on Amazon.
              </span>
            </p>
          </div>

          {/* Shop Now CTA */}
          <div className="space-y-3 pt-1">
            {hasValidAffiliate ? (
              <a
                href={product.affiliateUrl}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="w-full min-h-[52px] px-6 py-3.5 bg-[#C81E2B] hover:bg-[#A61722] text-white text-sm font-bold uppercase tracking-wider rounded-md inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <span>Shop Now</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="w-full min-h-[52px] px-6 py-3.5 bg-slate-200 text-slate-500 text-sm font-semibold rounded-md cursor-not-allowed"
              >
                Affiliate Link Currently Unavailable
              </button>
            )}

            <div className="p-3.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-600 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#1E3A5F] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#0F1115]">Amazon Associates Disclosure:</strong> As an Amazon Associate, Elite Fabrics earns from qualifying purchases. Checkout, shipping, and returns are completed directly on Amazon.
              </p>
            </div>
          </div>

          {/* Attributes: Colours & Sizes */}
          {(product.colors.length > 0 || product.sizes.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
              {product.colors.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Available Colors
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {product.colors.map((color) => (
                      <span
                        key={color}
                        className="px-2.5 py-1 bg-white border border-slate-300 text-xs font-medium text-[#0F1115] rounded"
                      >
                        {color}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {product.sizes.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Listed Sizes
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {product.sizes.map((size) => (
                      <span
                        key={size}
                        className="px-2.5 py-1 bg-white border border-slate-300 text-xs font-semibold text-[#0F1115] rounded"
                      >
                        {size}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Verified Product Details & Specs */}
          {(product.productType || product.season || product.material || product.subcategory) && (
            <dl className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-200 text-xs">
              {product.productType && (
                <div className="p-3 bg-white border border-slate-200 rounded-lg">
                  <dt className="text-slate-500 font-semibold uppercase tracking-wider">Product Type</dt>
                  <dd className="text-[#0F1115] font-semibold mt-0.5">{product.productType}</dd>
                </div>
              )}
              {product.season && (
                <div className="p-3 bg-white border border-slate-200 rounded-lg">
                  <dt className="text-slate-500 font-semibold uppercase tracking-wider">Season</dt>
                  <dd className="text-[#0F1115] font-semibold mt-0.5">{product.season}</dd>
                </div>
              )}
              {product.subcategory && (
                <div className="p-3 bg-white border border-slate-200 rounded-lg">
                  <dt className="text-slate-500 font-semibold uppercase tracking-wider">Subcategory</dt>
                  <dd className="text-[#0F1115] font-semibold mt-0.5">{product.subcategory}</dd>
                </div>
              )}
              {product.material && (
                <div className="p-3 bg-white border border-slate-200 rounded-lg">
                  <dt className="text-slate-500 font-semibold uppercase tracking-wider">Material</dt>
                  <dd className="text-[#0F1115] font-semibold mt-0.5">{product.material}</dd>
                </div>
              )}
            </dl>
          )}

          {/* Description */}
          <div className="space-y-2.5 pt-4 border-t border-slate-200">
            <h2 className="text-base font-serif-heading font-bold text-[#0F1115]">
              Product Description
            </h2>
            <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>

          {/* Verified Features List */}
          {product.features && product.features.length > 0 && (
            <div className="space-y-2.5 pt-4 border-t border-slate-200">
              <h2 className="text-base font-serif-heading font-bold text-[#0F1115]">
                Key Features
              </h2>
              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                {product.features.map((feat, idx) => (
                  <li key={`${idx}-${feat.slice(0, 12)}`}>{feat}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Fabric & Care Note */}
          {product.fabricNote && (
            <div className="p-4 bg-[#F1F5F9] border border-slate-200 rounded-xl space-y-1.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F]">
                Fabric &amp; Material Note
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                {product.fabricNote}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('fabric-guides')}
                className="text-xs font-semibold text-[#C81E2B] hover:underline pt-1 cursor-pointer"
              >
                Explore Fabric Guides →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6 pt-6 border-t border-slate-200">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1E3A5F]">
                More From {categoryLabel}
              </p>
              <h2 className="text-2xl font-serif-heading font-bold text-[#0F1115] mt-1">
                Related Products
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onNavigate={onNavigate}
                storeCategories={storeCategories}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
