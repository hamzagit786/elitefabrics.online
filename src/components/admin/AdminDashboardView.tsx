import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  isVerifiedAdminUser,
  signInWithAdminGoogle,
  signOutAdmin,
} from '../../firebase';
import {
  Product,
  ProductAvailability,
  ProductCategory,
  ProductCurrency,
} from '../../types';
import {
  deleteProductWithImages,
  fetchProductImages,
  ProductGalleryDraft,
  saveProductWithImages,
  subscribeAdminProducts,
  toggleProductPublish,
} from '../../services/productService';
import {
  AVAILABILITY_LABELS,
  CATEGORY_LABELS,
  CURRENCY_OPTIONS,
  calculateDiscountPercent,
  compressImageFileToDataUri,
  formatCurrencyPrice,
  isValidAmazonAffiliateUrl,
  sanitizeListTags,
  slugifyProductName,
} from '../../utils/storeHelpers';

interface AdminDashboardViewProps {
  user: User | null;
  authReady: boolean;
  onNavigate: (view: string, idOrSlug?: string) => void;
}

type AdminFilter = 'all' | 'men' | 'women' | 'children' | 'published' | 'drafts';

const PRESET_COLORS = ['Black', 'White', 'Cream', 'Navy', 'Olive', 'Beige', 'Charcoal', 'Terracotta'];
const PRESET_ADULT_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const PRESET_KIDS_SIZES = ['2Y', '4Y', '6Y', '8Y', '10Y', '12Y'];

interface FormState {
  existingProductId?: string;
  existingOwnerUid?: string;
  name: string;
  slug: string;
  slugManuallyEdited: boolean;
  category: ProductCategory;
  collectionTag: string;
  description: string;
  fabricNote: string;
  colorsText: string;
  sizesText: string;
  currency: ProductCurrency;
  regularPriceText: string;
  salePriceText: string;
  affiliateUrl: string;
  availability: ProductAvailability;
  published: boolean;
  featured: boolean;
  newArrival: boolean;
  seoTitle: string;
  metaDescription: string;
  images: ProductGalleryDraft[];
}

function createEmptyForm(): FormState {
  return {
    name: '',
    slug: '',
    slugManuallyEdited: false,
    category: 'women',
    collectionTag: '',
    description: '',
    fabricNote: '',
    colorsText: '',
    sizesText: '',
    currency: 'USD',
    regularPriceText: '',
    salePriceText: '',
    affiliateUrl: '',
    availability: 'in_stock',
    published: true,
    featured: false,
    newArrival: true,
    seoTitle: '',
    metaDescription: '',
    images: [],
  };
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  user,
  authReady,
  onNavigate,
}) => {
  const isAuthorized = isVerifiedAdminUser(user);

  const [products, setProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [mode, setMode] = useState<'list' | 'editor'>('list');
  const [filterTab, setFilterTab] = useState<AdminFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [form, setForm] = useState<FormState>(createEmptyForm());
  const [loadingEditorImages, setLoadingEditorImages] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!authReady || !isAuthorized) {
      setProducts([]);
      return;
    }
    setLoadingCatalog(true);
    const unsub = subscribeAdminProducts(
      (list) => {
        setProducts(list);
        setLoadingCatalog(false);
      },
      (err) => {
        setStatusNotice({
          type: 'error',
          message: `Database sync error: ${err.message}`,
        });
        setLoadingCatalog(false);
      }
    );
    return () => unsub();
  }, [authReady, isAuthorized]);

  const stats = useMemo(() => {
    const publishedCount = products.filter((p) => p.published).length;
    const draftCount = products.length - publishedCount;
    const discountedCount = products.filter((p) => p.discountPercent > 0).length;
    return { total: products.length, publishedCount, draftCount, discountedCount };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return products.filter((p) => {
      if (filterTab === 'men' && p.category !== 'men') return false;
      if (filterTab === 'women' && p.category !== 'women') return false;
      if (filterTab === 'children' && p.category !== 'children') return false;
      if (filterTab === 'published' && !p.published) return false;
      if (filterTab === 'drafts' && p.published) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.collectionTag.toLowerCase().includes(q)
      );
    });
  }, [products, filterTab, searchTerm]);

  const handleGoogleLogin = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithAdminGoogle();
    } catch (err: any) {
      const msg = err?.message || 'Sign-in was cancelled or blocked.';
      setAuthError(
        msg.includes('unauthorized-domain')
          ? 'This domain is not yet authorized in Firebase Authentication. Add this domain under Firebase Console -> Authentication -> Settings -> Authorized Domains.'
          : msg
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError('');
    await signOutAdmin();
  };

  const openCreateForm = () => {
    setForm(createEmptyForm());
    setImageUrlInput('');
    setFormError('');
    setMode('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditForm = async (product: Product) => {
    setFormError('');
    setImageUrlInput('');
    setForm({
      existingProductId: product.id,
      existingOwnerUid: product.ownerUid,
      name: product.name,
      slug: product.slug,
      slugManuallyEdited: true,
      category: product.category,
      collectionTag: product.collectionTag,
      description: product.description,
      fabricNote: product.fabricNote,
      colorsText: product.colors.join(', '),
      sizesText: product.sizes.join(', '),
      currency: product.currency,
      regularPriceText: String(product.regularPrice),
      salePriceText:
        product.salePrice < product.regularPrice ? String(product.salePrice) : '',
      affiliateUrl: product.affiliateUrl,
      availability: product.availability,
      published: product.published,
      featured: product.featured,
      newArrival: product.newArrival,
      seoTitle: product.seoTitle,
      metaDescription: product.metaDescription,
      images: product.primaryImage
        ? [
            {
              sourceType: product.primaryImage.startsWith('https://') ? 'url' : 'upload',
              url: product.primaryImage,
              alt: product.name,
              isPrimary: true,
            },
          ]
        : [],
    });
    setMode('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    setLoadingEditorImages(true);
    try {
      const gallery = await fetchProductImages(product.id, true);
      if (gallery.length > 0) {
        setForm((prev) => ({
          ...prev,
          images: gallery.map((img, idx) => ({
            id: img.id,
            sourceType: img.sourceType,
            url: img.url,
            alt: img.alt,
            isPrimary: idx === 0 || img.isPrimary,
          })),
        }));
      }
    } catch {
      // Keep fallback primary image if subcollection load failed
    } finally {
      setLoadingEditorImages(false);
    }
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setFormError('');
    setUploadingImages(true);
    try {
      const remainingSlots = Math.max(0, 12 - form.images.length);
      const selected = Array.from(files).slice(0, remainingSlots);
      if (selected.length === 0) {
        setFormError('Maximum 12 images per product reached.');
        return;
      }

      const compressedDrafts: ProductGalleryDraft[] = [];
      for (const file of selected) {
        if (!file.type.startsWith('image/')) continue;
        const dataUri = await compressImageFileToDataUri(file, {
          maxDim: 960,
          maxChars: 360000,
        });
        compressedDrafts.push({
          sourceType: 'upload',
          url: dataUri,
          alt: form.name ? `${form.name} detail photo` : 'Product fashion photo',
          isPrimary: false,
        });
      }

      setForm((prev) => {
        const merged = [...prev.images, ...compressedDrafts].slice(0, 12);
        if (merged.length > 0 && !merged.some((i) => i.isPrimary)) {
          merged[0].isPrimary = true;
        }
        return { ...prev, images: merged };
      });
    } catch (err: any) {
      setFormError(err?.message || 'Failed to process one or more selected images.');
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('https://')) {
      setFormError('External image URLs must start with https://');
      return;
    }
    if (form.images.length >= 12) {
      setFormError('Maximum 12 images per product reached.');
      return;
    }
    setFormError('');
    setForm((prev) => {
      const next: ProductGalleryDraft[] = [
        ...prev.images,
        {
          sourceType: 'url',
          url: trimmed,
          alt: prev.name ? `${prev.name} gallery photo` : 'Product gallery photo',
          isPrimary: prev.images.length === 0,
        },
      ];
      return { ...prev, images: next };
    });
    setImageUrlInput('');
  };

  const setPrimaryImageIndex = (index: number) => {
    setForm((prev) => {
      const updated = prev.images.map((img, i) => ({
        ...img,
        isPrimary: i === index,
      }));
      return { ...prev, images: updated };
    });
  };

  const moveImage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= form.images.length) return;
    setForm((prev) => {
      const copy = [...prev.images];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...prev, images: copy };
    });
  };

  const removeImageIndex = (index: number) => {
    setForm((prev) => {
      const filtered = prev.images.filter((_, i) => i !== index);
      if (filtered.length > 0 && !filtered.some((i) => i.isPrimary)) {
        filtered[0].isPrimary = true;
      }
      return { ...prev, images: filtered };
    });
  };

  const appendPresetToken = (field: 'colorsText' | 'sizesText', value: string) => {
    const current = sanitizeListTags(form[field]);
    if (current.some((c) => c.toLowerCase() === value.toLowerCase())) return;
    const next = [...current, value].join(', ');
    setForm((prev) => ({ ...prev, [field]: next }));
  };

  const regularNum = Number(form.regularPriceText);
  const saleNum = form.salePriceText.trim() ? Number(form.salePriceText) : regularNum;
  const liveDiscount = calculateDiscountPercent(regularNum, saleNum);
  const saleValidationError = useMemo(() => {
    if (!form.regularPriceText.trim()) return '';
    if (!Number.isFinite(regularNum) || regularNum <= 0) return 'Regular price must be greater than zero.';
    if (form.salePriceText.trim()) {
      if (!Number.isFinite(saleNum) || saleNum <= 0) return 'Sale price must be greater than zero.';
      if (saleNum > regularNum) return 'Sale price cannot exceed the regular price.';
    }
    return '';
  }, [form.regularPriceText, form.salePriceText, regularNum, saleNum]);

  const handleSubmitProduct = async (e: React.FormEvent, overridePublish?: boolean) => {
    e.preventDefault();
    setFormError('');

    if (form.name.trim().length < 2) {
      setFormError('Please enter a product name (minimum 2 characters).');
      return;
    }
    if (form.description.trim().length < 10) {
      setFormError('Please provide a complete product description (minimum 10 characters).');
      return;
    }
    if (saleValidationError) {
      setFormError(saleValidationError);
      return;
    }
    if (!Number.isFinite(regularNum) || regularNum <= 0) {
      setFormError('Regular price is required and must be a positive number.');
      return;
    }
    if (form.affiliateUrl.trim() && !isValidAmazonAffiliateUrl(form.affiliateUrl.trim())) {
      setFormError('Amazon Affiliate URL must be a valid https:// address.');
      return;
    }
    if (form.images.length === 0) {
      setFormError('Please upload or add at least one product image (5+ recommended).');
      return;
    }

    const finalPublished = overridePublish !== undefined ? overridePublish : form.published;

    setSavingProduct(true);
    try {
      await saveProductWithImages(
        {
          existingProductId: form.existingProductId,
          existingOwnerUid: form.existingOwnerUid,
          name: form.name,
          slug: form.slug || slugifyProductName(form.name),
          category: form.category,
          collectionTag: form.collectionTag,
          description: form.description,
          fabricNote: form.fabricNote,
          colors: sanitizeListTags(form.colorsText, 20, 60),
          sizes: sanitizeListTags(form.sizesText, 20, 40),
          currency: form.currency,
          regularPrice: regularNum,
          salePrice: form.salePriceText.trim() ? Number(form.salePriceText) : null,
          affiliateUrl: form.affiliateUrl.trim(),
          availability: form.availability,
          published: finalPublished,
          featured: form.featured,
          newArrival: form.newArrival,
          seoTitle: form.seoTitle,
          metaDescription: form.metaDescription,
          images: form.images,
        },
        products
      );

      setStatusNotice({
        type: 'success',
        message: form.existingProductId
          ? `Updated "${form.name.trim()}" cleanly.`
          : finalPublished
            ? `Published "${form.name.trim()}" to the storefront.`
            : `Saved "${form.name.trim()}" as a draft.`,
      });
      setMode('list');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setFormError(err?.message || 'Unable to save product. Check required fields and connection.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleTogglePublish = async (product: Product) => {
    setBusyProductId(product.id);
    setStatusNotice(null);
    try {
      await toggleProductPublish(product, !product.published);
      setStatusNotice({
        type: 'success',
        message: !product.published
          ? `"${product.name}" is now live on the storefront.`
          : `"${product.name}" has been moved back to drafts.`,
      });
    } catch (err: any) {
      setStatusNotice({
        type: 'error',
        message: err?.message || 'Could not update publish status.',
      });
    } finally {
      setBusyProductId(null);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    setBusyProductId(product.id);
    setStatusNotice(null);
    try {
      await deleteProductWithImages(product.id);
      setPendingDeleteId(null);
      setStatusNotice({
        type: 'success',
        message: `Deleted "${product.name}" permanently.`,
      });
    } catch (err: any) {
      setStatusNotice({
        type: 'error',
        message: err?.message || 'Failed to delete product.',
      });
    } finally {
      setBusyProductId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#9E472A] mx-auto" />
        <p className="text-sm text-[#5C554B]">Verifying administrator session...</p>
      </div>
    );
  }

  // Strictly Restricted Auth Gate
  if (!isAuthorized) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 sm:py-24">
        <div className="bg-white border border-[#E6E0D7] rounded-2xl p-8 space-y-6 text-center shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#F4EFEA] border border-[#E2DBD0] flex items-center justify-center mx-auto text-[#1C1C1C]">
            <Lock className="w-5 h-5" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-serif-heading font-bold text-[#1C1C1C]">
              Store Catalog Admin
            </h1>
            <p className="text-sm text-[#5C554B] leading-relaxed">
              This private dashboard manages live products, multi-image galleries, pricing, and Amazon affiliate links for Elite Fabrics. Sign in with the authorized store owner Google account to continue.
            </p>
          </div>

          {user && !isAuthorized && (
            <div className="p-4 bg-[#FAF4EB] border border-[#EADBCA] rounded-lg text-xs text-[#7D3620] space-y-2 text-left">
              <p className="font-semibold">
                Signed in as {user.email || 'unknown account'}
              </p>
              <p>
                Access is restricted to verified store administrator <strong>{ADMIN_EMAIL}</strong>.
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1C1C] underline cursor-pointer pt-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out and choose another Google account</span>
              </button>
            </div>
          )}

          {authError && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 text-left">
              {authError}
            </div>
          )}

          <div className="pt-2 flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn}
              className="gsi-material-button w-full max-w-[280px]"
            >
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg viewBox="0 0 48 48" className="w-full h-full">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  {signingIn ? 'Signing in...' : 'Sign in with Google'}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-xs text-[#6B655C] hover:text-[#1C1C1C] underline cursor-pointer"
            >
              Return to Public Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Admin Top Header */}
      <div className="bg-white border border-[#E6E0D7] rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9E472A]">
            Owner Portal · {user?.email}
          </p>
          <h1 className="text-2xl sm:text-3xl font-serif-heading font-bold text-[#1C1C1C]">
            Catalog &amp; Affiliate Product Manager
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === 'list' ? (
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#1C1C1C] hover:bg-[#9E472A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMode('list')}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#FAF8F5] hover:bg-[#EFE9DF] text-[#1C1C1C] border border-[#D4CCC0] text-xs font-semibold rounded-md transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Products</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-4 py-2.5 min-h-[42px] bg-white hover:bg-[#FAF8F5] text-[#1C1C1C] border border-[#D4CCC0] text-xs font-semibold rounded-md transition-colors cursor-pointer"
          >
            View Storefront
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] text-xs font-semibold text-[#5C554B] hover:text-[#1C1C1C] border border-transparent hover:border-[#D4CCC0] rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {statusNotice && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center justify-between gap-4 ${
            statusNotice.type === 'success'
              ? 'bg-[#F1F7F3] border-[#B7D7C2] text-[#225438]'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{statusNotice.message}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-xs font-semibold underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {mode === 'list' ? (
        <div className="space-y-6">
          {/* KPI Summary Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-tabular">
            <div className="bg-white border border-[#E6E0D7] rounded-xl p-4">
              <p className="text-xs text-[#6B655C]">Total Products</p>
              <p className="text-2xl font-bold text-[#1C1C1C] mt-1">{stats.total}</p>
            </div>
            <div className="bg-white border border-[#E6E0D7] rounded-xl p-4">
              <p className="text-xs text-[#6B655C]">Published Live</p>
              <p className="text-2xl font-bold text-[#225438] mt-1">{stats.publishedCount}</p>
            </div>
            <div className="bg-white border border-[#E6E0D7] rounded-xl p-4">
              <p className="text-xs text-[#6B655C]">Saved Drafts</p>
              <p className="text-2xl font-bold text-[#7A7266] mt-1">{stats.draftCount}</p>
            </div>
            <div className="bg-white border border-[#E6E0D7] rounded-xl p-4">
              <p className="text-xs text-[#6B655C]">Discounted Deals</p>
              <p className="text-2xl font-bold text-[#9E472A] mt-1">{stats.discountedCount}</p>
            </div>
          </div>

          {/* Search & Filter Strip */}
          <div className="bg-white border border-[#E6E0D7] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'men', label: 'Men' },
                  { id: 'women', label: 'Women' },
                  { id: 'children', label: 'Children' },
                  { id: 'published', label: 'Published' },
                  { id: 'drafts', label: 'Drafts' },
                ] as { id: AdminFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    filterTab === tab.id
                      ? 'bg-[#1C1C1C] text-white'
                      : 'bg-[#FAF8F5] text-[#4A453E] hover:bg-[#EFE9DF]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-[#7A7266] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by product name or slug..."
                className="w-full pl-9 pr-3 py-2 min-h-[40px] bg-[#FAF8F5] border border-[#D9D1C5] rounded-md text-xs text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
              />
            </div>
          </div>

          {/* Product Inventory List */}
          {loadingCatalog ? (
            <div className="bg-white border border-[#E6E0D7] rounded-xl p-12 text-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#9E472A] mx-auto" />
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#E6E0D7] rounded-xl p-12 text-center space-y-4">
              <h2 className="text-xl font-serif-heading font-bold text-[#1C1C1C]">
                {products.length === 0 ? 'Your Catalog Is Empty' : 'No Products Match This Filter'}
              </h2>
              <p className="text-sm text-[#5C554B] max-w-md mx-auto">
                {products.length === 0
                  ? 'Add your first curated fashion item with 5+ photos, pricing, currency, and Amazon affiliate link.'
                  : 'Clear filters or search text to view all items.'}
              </p>
              {products.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#1C1C1C] hover:bg-[#9E472A] text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add First Product</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredProducts.map((p) => {
                const isBusy = busyProductId === p.id;
                const hasSale = p.discountPercent > 0 && p.salePrice < p.regularPrice;

                return (
                  <div
                    key={p.id}
                    className="bg-white border border-[#E6E0D7] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#F5F1EA] border border-[#E6E0D7] shrink-0">
                        {p.primaryImage ? (
                          <img
                            src={p.primaryImage}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : null}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[#9E472A]">
                            {CATEGORY_LABELS[p.category]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-semibold ${
                              p.published ? 'text-[#225438]' : 'text-[#7A7266]'
                            }`}
                          >
                            {p.published ? 'Published' : 'Draft'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#6B655C] font-tabular">
                            {p.imageCount} {p.imageCount === 1 ? 'photo' : 'photos'}
                          </span>
                        </div>

                        <h3 className="text-base font-serif-heading font-bold text-[#1C1C1C] truncate">
                          {p.name}
                        </h3>

                        <div className="flex flex-wrap items-baseline gap-2.5 text-xs font-tabular">
                          <span className="font-bold text-[#1C1C1C]">
                            {formatCurrencyPrice(hasSale ? p.salePrice : p.regularPrice, p.currency)}
                          </span>
                          {hasSale && (
                            <>
                              <span className="text-[#7A7266] line-through">
                                {formatCurrencyPrice(p.regularPrice, p.currency)}
                              </span>
                              <span className="font-semibold text-[#9E472A]">
                                {p.discountPercent}% OFF
                              </span>
                            </>
                          )}
                          <span aria-hidden="true" className="text-[#C7BFAE]">·</span>
                          <span className="text-[#6B655C]">
                            {AVAILABILITY_LABELS[p.availability]}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleTogglePublish(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] bg-[#FAF8F5] hover:bg-[#EFE9DF] border border-[#D4CCC0] rounded-md text-xs font-semibold text-[#1C1C1C] cursor-pointer disabled:opacity-50"
                      >
                        {p.published ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Unpublish</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 text-[#225438]" />
                            <span>Publish</span>
                          </>
                        )}
                      </button>

                      {p.published && (
                        <a
                          href={`/product/${p.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate('product', p.slug);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] bg-white hover:bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-xs font-semibold text-[#1C1C1C]"
                        >
                          <span>View</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEditForm(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] bg-[#1C1C1C] hover:bg-[#333333] text-white rounded-md text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {pendingDeleteId === p.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteProduct(p)}
                            className="px-3 py-2 min-h-[38px] bg-red-700 hover:bg-red-800 text-white rounded-md text-xs font-semibold cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="px-2.5 py-2 min-h-[38px] bg-[#FAF8F5] border border-[#D4CCC0] text-[#4A453E] rounded-md text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(p.id)}
                          aria-label={`Delete ${p.name}`}
                          className="p-2 min-h-[38px] min-w-[38px] flex items-center justify-center text-[#7A7266] hover:text-red-700 border border-[#E6E0D7] hover:border-red-300 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Create / Edit Product Form */
        <form onSubmit={(e) => handleSubmitProduct(e)} className="space-y-8">
          {formError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
              {formError}
            </div>
          )}

          {/* Section 1: Core Product Identity */}
          <div className="bg-white border border-[#E6E0D7] rounded-xl p-6 sm:p-8 space-y-6">
            <h2 className="text-xl font-serif-heading font-bold text-[#1C1C1C] border-b border-[#F0EAE0] pb-3">
              1. Product Identity &amp; Department
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#1C1C1C]">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name: val,
                      slug: prev.slugManuallyEdited ? prev.slug : slugifyProductName(val),
                    }));
                  }}
                  placeholder="e.g. Tailored Belgian Linen Shirt"
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#1C1C1C]">
                  SEO URL Slug * (/product/{form.slug || 'product-slug'})
                </label>
                <input
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      slug: slugifyProductName(e.target.value),
                      slugManuallyEdited: true,
                    }))
                  }
                  placeholder="tailored-belgian-linen-shirt"
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm font-mono text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#1C1C1C]">
                  Category *
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, category: e.target.value as ProductCategory }))
                  }
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                >
                  <option value="men">Men (/men)</option>
                  <option value="women">Women (/women)</option>
                  <option value="children">Children (/children)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#1C1C1C]">
                  Collection / Style Label (Optional)
                </label>
                <input
                  type="text"
                  value={form.collectionTag}
                  onChange={(e) => setForm((prev) => ({ ...prev, collectionTag: e.target.value }))}
                  placeholder="e.g. Summer Linen, Tailored Coats, Everyday Cotton"
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#1C1C1C]">
                Full Product Description *
              </label>
              <textarea
                rows={5}
                required
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Describe cut, silhouette, fabric composition, weave feel, seasonal wearability, and styling details..."
                className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#1C1C1C]">
                Textile &amp; Material Note (Optional — shown on PDP)
              </label>
              <input
                type="text"
                value={form.fabricNote}
                onChange={(e) => setForm((prev) => ({ ...prev, fabricNote: e.target.value }))}
                placeholder="e.g. 100% Organic Cotton Poplin · 140 GSM breathable plain weave"
                className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
              />
            </div>
          </div>

          {/* Section 2: Pricing, Currency & Amazon Affiliate Link */}
          <div className="bg-white border border-[#E6E0D7] rounded-xl p-6 sm:p-8 space-y-6">
            <h2 className="text-xl font-serif-heading font-bold text-[#1C1C1C] border-b border-[#F0EAE0] pb-3">
              2. Pricing, Currency &amp; Amazon Affiliate Link
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#1C1C1C]">
                  Currency *
                </label>
                <select
                  value={form.currency}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, currency: e.target.value as ProductCurrency }))
                  }
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                >
                  {CURRENCY_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#1C1C1C]">
                  Regular Price *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={form.regularPriceText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, regularPriceText: e.target.value }))
                  }
                  placeholder="89.99"
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm font-tabular text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#1C1C1C]">
                  Sale Price (Leave blank if none)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={form.salePriceText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, salePriceText: e.target.value }))
                  }
                  placeholder="64.99"
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm font-tabular text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                />
              </div>
            </div>

            {/* Live Pricing Calculation Readout */}
            {regularNum > 0 && (
              <div className="p-3.5 bg-[#FAF8F5] border border-[#E6E0D7] rounded-lg flex flex-wrap items-center gap-3 text-xs font-tabular">
                <span className="font-semibold text-[#6B655C]">Live Display Preview:</span>
                {saleValidationError ? (
                  <span className="text-red-700 font-semibold">{saleValidationError}</span>
                ) : liveDiscount > 0 ? (
                  <>
                    <span className="text-base font-bold text-[#1C1C1C]">
                      {formatCurrencyPrice(saleNum, form.currency)}
                    </span>
                    <span className="line-through text-[#7A7266]">
                      {formatCurrencyPrice(regularNum, form.currency)}
                    </span>
                    <span className="font-semibold text-[#9E472A]">
                      Automatic Discount: {liveDiscount}% OFF
                    </span>
                  </>
                ) : (
                  <span className="text-base font-bold text-[#1C1C1C]">
                    {formatCurrencyPrice(regularNum, form.currency)} (Standard Price — no discount badge)
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-[#1C1C1C]">
                  Exact Amazon Affiliate Product URL (https://...)
                </label>
                <input
                  type="url"
                  value={form.affiliateUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, affiliateUrl: e.target.value }))}
                  placeholder="https://www.amazon.com/dp/..."
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#1C1C1C]">
                  Availability Status
                </label>
                <select
                  value={form.availability}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      availability: e.target.value as ProductAvailability,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                >
                  <option value="in_stock">In Stock</option>
                  <option value="check_amazon">Check Availability on Amazon</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Variants (Colours & Sizes) */}
          <div className="bg-white border border-[#E6E0D7] rounded-xl p-6 sm:p-8 space-y-6">
            <h2 className="text-xl font-serif-heading font-bold text-[#1C1C1C] border-b border-[#F0EAE0] pb-3">
              3. Colours &amp; Sizes
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-[#1C1C1C]">
                  Available Colours (comma separated)
                </label>
                <input
                  type="text"
                  value={form.colorsText}
                  onChange={(e) => setForm((prev) => ({ ...prev, colorsText: e.target.value }))}
                  placeholder="Ivory, Navy, Olive"
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => appendPresetToken('colorsText', c)}
                      className="px-2.5 py-1 text-xs bg-[#FAF8F5] hover:bg-[#EFE9DF] border border-[#D9D1C5] rounded text-[#4A453E] cursor-pointer"
                    >
                      + {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-[#1C1C1C]">
                  Available Sizes (comma separated)
                </label>
                <input
                  type="text"
                  value={form.sizesText}
                  onChange={(e) => setForm((prev) => ({ ...prev, sizesText: e.target.value }))}
                  placeholder="S, M, L, XL"
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {(form.category === 'children' ? PRESET_KIDS_SIZES : PRESET_ADULT_SIZES).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => appendPresetToken('sizesText', s)}
                      className="px-2.5 py-1 text-xs bg-[#FAF8F5] hover:bg-[#EFE9DF] border border-[#D9D1C5] rounded text-[#4A453E] cursor-pointer"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Multi-Image Gallery Manager (Supports 5+ Images cleanly) */}
          <div className="bg-white border border-[#E6E0D7] rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F0EAE0] pb-3">
              <div>
                <h2 className="text-xl font-serif-heading font-bold text-[#1C1C1C]">
                  4. Product Photo Gallery
                </h2>
                <p className="text-xs text-[#6B655C] mt-0.5">
                  Upload multiple product photos (5+ recommended for PDP gallery; compressed automatically) or paste HTTPS image URLs.
                </p>
              </div>
              <span className="text-xs font-semibold font-tabular text-[#9E472A]">
                {form.images.length} / 12 images added
              </span>
            </div>

            {loadingEditorImages ? (
              <div className="py-8 text-center text-xs text-[#6B655C] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#9E472A]" />
                <span>Loading existing product gallery images...</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Upload Files */}
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFilesSelected(e.dataTransfer.files);
                }}
                className="border-2 border-dashed border-[#D0C7B8] hover:border-[#9E472A] bg-[#FAF8F5] rounded-xl p-6 text-center cursor-pointer transition-colors space-y-2"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />
                {uploadingImages ? (
                  <Loader2 className="w-6 h-6 animate-spin text-[#9E472A] mx-auto" />
                ) : (
                  <Upload className="w-6 h-6 text-[#9E472A] mx-auto" />
                )}
                <p className="text-sm font-semibold text-[#1C1C1C]">
                  {uploadingImages ? 'Optimizing images...' : 'Click or drop multiple product images'}
                </p>
                <p className="text-xs text-[#6B655C]">
                  Select 5+ photos at once (JPG, PNG, WebP)
                </p>
              </div>

              {/* External HTTPS Image URL Input */}
              <div className="bg-[#FAF8F5] border border-[#E6E0D7] rounded-xl p-6 flex flex-col justify-center space-y-3">
                <label className="text-xs font-semibold text-[#1C1C1C] flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4 text-[#9E472A]" />
                  <span>Or Add Direct Image URL (HTTPS)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="https://m.media-amazon.com/images/..."
                    className="flex-1 px-3 py-2 min-h-[42px] bg-white border border-[#D4CCC0] rounded-md text-xs text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-4 py-2 min-h-[42px] bg-[#1C1C1C] hover:bg-[#9E472A] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Add Photo
                  </button>
                </div>
              </div>
            </div>

            {/* Gallery Previews Grid */}
            {form.images.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                {form.images.map((img, idx) => (
                  <div
                    key={idx}
                    className={`border rounded-xl overflow-hidden bg-[#FAF8F5] flex flex-col justify-between ${
                      img.isPrimary ? 'border-[#9E472A]' : 'border-[#E6E0D7]'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-white relative overflow-hidden">
                      <img
                        src={img.url}
                        alt={img.alt || `Photo ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#1C1C1C]/85 text-white text-[11px] font-tabular rounded">
                        #{idx + 1} {img.isPrimary ? '· Primary' : ''}
                      </span>
                    </div>

                    <div className="p-3 space-y-2.5">
                      <input
                        type="text"
                        value={img.alt}
                        onChange={(e) => {
                          const val = e.target.value;
                          setForm((prev) => ({
                            ...prev,
                            images: prev.images.map((item, i) =>
                              i === idx ? { ...item, alt: val } : item
                            ),
                          }));
                        }}
                        placeholder="Image alt description"
                        className="w-full px-2.5 py-1.5 bg-white border border-[#D9D1C5] rounded text-xs text-[#1C1C1C]"
                      />

                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move photo earlier"
                            className="p-1.5 bg-white border border-[#D9D1C5] rounded text-xs text-[#1C1C1C] disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 1)}
                            disabled={idx === form.images.length - 1}
                            aria-label="Move photo later"
                            className="p-1.5 bg-white border border-[#D9D1C5] rounded text-xs text-[#1C1C1C] disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {!img.isPrimary && (
                          <button
                            type="button"
                            onClick={() => setPrimaryImageIndex(idx)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-[#EFE9DF] border border-[#D9D1C5] rounded text-xs font-medium text-[#1C1C1C] cursor-pointer"
                          >
                            <Star className="w-3 h-3 text-[#9E472A]" />
                            <span>Set Primary</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => removeImageIndex(idx)}
                          aria-label="Remove photo"
                          className="p-1.5 bg-white hover:bg-red-50 border border-[#D9D1C5] hover:border-red-300 rounded text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 5: Visibility & Search Engine Optimization */}
          <div className="bg-white border border-[#E6E0D7] rounded-xl p-6 sm:p-8 space-y-6">
            <h2 className="text-xl font-serif-heading font-bold text-[#1C1C1C] border-b border-[#F0EAE0] pb-3">
              5. Visibility &amp; Product SEO
            </h2>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2.5 text-sm font-medium text-[#1C1C1C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm((prev) => ({ ...prev, published: e.target.checked }))}
                  className="w-4 h-4 accent-[#9E472A]"
                />
                <span>Published (visible on Storefront, Categories &amp; Search)</span>
              </label>

              <label className="flex items-center gap-2.5 text-sm font-medium text-[#1C1C1C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
                  className="w-4 h-4 accent-[#9E472A]"
                />
                <span>Featured Outfits Section</span>
              </label>

              <label className="flex items-center gap-2.5 text-sm font-medium text-[#1C1C1C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.newArrival}
                  onChange={(e) => setForm((prev) => ({ ...prev, newArrival: e.target.checked }))}
                  className="w-4 h-4 accent-[#9E472A]"
                />
                <span>New Arrivals Section</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label className="font-semibold text-[#1C1C1C]">SEO Title Tag</label>
                  <span className="text-[#7A7266] font-tabular">{form.seoTitle.length} / 160</span>
                </div>
                <input
                  type="text"
                  maxLength={160}
                  value={form.seoTitle}
                  onChange={(e) => setForm((prev) => ({ ...prev, seoTitle: e.target.value }))}
                  placeholder="Optional custom title for Google Search results"
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label className="font-semibold text-[#1C1C1C]">Meta Description</label>
                  <span className="text-[#7A7266] font-tabular">{form.metaDescription.length} / 320</span>
                </div>
                <input
                  type="text"
                  maxLength={320}
                  value={form.metaDescription}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, metaDescription: e.target.value }))
                  }
                  placeholder="Short search snippet summary (120-160 characters ideal)"
                  className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#FAF8F5] border border-[#D4CCC0] rounded-md text-sm text-[#1C1C1C] focus:outline-none focus:border-[#1C1C1C]"
                />
              </div>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setMode('list')}
              className="px-5 py-3 min-h-[44px] bg-white hover:bg-[#FAF8F5] border border-[#D4CCC0] text-[#1C1C1C] text-xs font-semibold rounded-md transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={savingProduct}
              onClick={(e) => handleSubmitProduct(e, false)}
              className="px-5 py-3 min-h-[44px] bg-[#F4EFEA] hover:bg-[#E8E0D4] border border-[#D4CCC0] text-[#1C1C1C] text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-50"
            >
              Save as Draft
            </button>

            <button
              type="submit"
              disabled={savingProduct}
              onClick={() => {}}
              className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] bg-[#1C1C1C] hover:bg-[#9E472A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-50"
            >
              {savingProduct ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Product...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>{form.published ? 'Publish Product Live' : 'Save Product'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
