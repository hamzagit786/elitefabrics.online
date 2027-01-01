import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { DocumentSnapshot } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  Settings,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { auth, isVerifiedAdminUser, signOutAdmin } from '../../firebase';
import {
  Product,
  ProductAvailability,
  ProductCategory,
  ProductCurrency,
  ProductSeason,
  StoreCategoryItem,
} from '../../types';
import {
  CmsArticle,
  CmsPage,
  GeneralSiteSettings,
  HomepageSettings,
  MediaAsset,
  NavigationItem,
} from '../../types/cms';
import { DEFAULT_GENERAL_SETTINGS, DEFAULT_HOMEPAGE_SETTINGS } from '../../data/cmsDefaults';
import {
  fetchMediaLibraryPage,
  MEDIA_PAGE_SIZE,
  subscribeAdminCmsArticles,
  subscribeAdminCmsPages,
  subscribeAdminNavigation,
  subscribeWebsiteSettings,
} from '../../services/cmsService';
import {
  compressImageForFirestore,
  formatByteSize,
} from '../../utils/imageCompression';
import { ArticlesManagerTab } from './cms/ArticlesManagerTab';
import { PagesManagerTab } from './cms/PagesManagerTab';
import { HomepageEditorTab } from './cms/HomepageEditorTab';
import { SiteSettingsTab } from './cms/SiteSettingsTab';
import { NavigationManagerTab } from './cms/NavigationManagerTab';
import { MediaLibraryTab } from './cms/MediaLibraryTab';
import {
  deleteProductWithImages,
  deleteStoreCategory,
  fetchProductImages,
  ProductGalleryDraft,
  saveProductWithImages,
  saveStoreCategory,
  subscribeAdminProducts,
  subscribeCategories,
  toggleProductPublish,
} from '../../services/productService';
import {
  calculateDiscountPercent,
  CATEGORY_LABELS,
  CURRENCY_OPTIONS,
  formatCurrencyPrice,
  getStoreCategoryLabel,
  isValidAmazonAffiliateUrl,
  isValidVideoUrl,
  mergeStoreCategories,
  sanitizeListTags,
  SEASON_OPTIONS,
  slugifyProductName,
} from '../../utils/storeHelpers';

interface AdminDashboardViewProps {
  onNavigate: (view: string, idOrSlug?: string) => void;
}

type SellerTab =
  | 'overview'
  | 'editor'
  | 'products'
  | 'drafts'
  | 'categories'
  | 'articles'
  | 'pages'
  | 'homepage'
  | 'navigation'
  | 'media'
  | 'settings';

interface ProductFormState {
  existingProductId?: string;
  existingOwnerUid?: string;
  existingCreatedAtMs?: number;
  name: string;
  slug: string;
  slugTouched: boolean;
  description: string;
  category: ProductCategory;
  storeCategory: string;
  subcategory: string;
  productType: string;
  season: ProductSeason;
  brand: string;
  material: string;
  featuresInput: string;
  collectionTag: string;
  fabricNote: string;
  colorsInput: string;
  sizesInput: string;
  currency: ProductCurrency;
  sellingPrice: string;
  originalPrice: string;
  priceVerifiedDate: string;
  affiliateUrl: string;
  videoUrl: string;
  availability: ProductAvailability;
  seoTitle: string;
  metaDescription: string;
  published: boolean;
  featured: boolean;
  newArrival: boolean;
  galleryImages: ProductGalleryDraft[];
}

const MAX_IMAGES_PER_PRODUCT = 12;

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function createEmptyForm(): ProductFormState {
  return {
    name: '',
    slug: '',
    slugTouched: false,
    description: '',
    category: 'women',
    storeCategory: 'summer-outfits',
    subcategory: '',
    productType: '',
    season: '',
    brand: '',
    material: '',
    featuresInput: '',
    collectionTag: '',
    fabricNote: '',
    colorsInput: '',
    sizesInput: '',
    currency: 'USD',
    sellingPrice: '',
    originalPrice: '',
    priceVerifiedDate: getTodayIso(),
    affiliateUrl: '',
    videoUrl: '',
    availability: 'check_amazon',
    seoTitle: '',
    metaDescription: '',
    published: true,
    featured: false,
    newArrival: true,
    galleryImages: [],
  };
}

function ensureSinglePrimary(images: ProductGalleryDraft[]): ProductGalleryDraft[] {
  if (images.length === 0) return [];
  const primaryIdx = images.findIndex((img) => img.isPrimary);
  const chosenIdx = primaryIdx >= 0 ? primaryIdx : 0;
  return images.map((img, idx) => ({
    ...img,
    isPrimary: idx === chosenIdx,
  }));
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ onNavigate }) => {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);

  const [activeTab, setActiveTab] = useState<SellerTab>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [customCategories, setCustomCategories] = useState<StoreCategoryItem[]>([]);
  const [cmsArticles, setCmsArticles] = useState<CmsArticle[]>([]);
  const [cmsPages, setCmsPages] = useState<CmsPage[]>([]);
  const [siteGeneral, setSiteGeneral] = useState<GeneralSiteSettings>(DEFAULT_GENERAL_SETTINGS);
  const [siteHomepage, setSiteHomepage] = useState<HomepageSettings>(DEFAULT_HOMEPAGE_SETTINGS);
  const [navItems, setNavItems] = useState<NavigationItem[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaAsset[]>([]);
  const [mediaCursor, setMediaCursor] = useState<DocumentSnapshot | null>(null);
  const [mediaHasMore, setMediaHasMore] = useState(false);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [loadingMoreMedia, setLoadingMoreMedia] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterDepartment, setFilterDepartment] = useState<'all' | ProductCategory>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [form, setForm] = useState<ProductFormState>(createEmptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [showUrlAdder, setShowUrlAdder] = useState(false);
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);

  const [banner, setBanner] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Category manager state
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [editingCatSlug, setEditingCatSlug] = useState<string | null>(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);
  const [savingCat, setSavingCat] = useState(false);

  const allCategories = useMemo(
    () => mergeStoreCategories(customCategories),
    [customCategories]
  );

  // Guard: redirect unauthorized visitors cleanly to /admin/login
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!isVerifiedAdminUser(nextUser)) {
        onNavigate('admin-login');
      }
    });
    return () => unsub();
  }, [onNavigate]);

  // Subscribe to admin products & categories once verified
  useEffect(() => {
    if (!authReady || !isVerifiedAdminUser(user)) return;

    setLoadingProducts(true);
    const unsubProducts = subscribeAdminProducts(
      (items) => {
        setProducts(items);
        setLoadingProducts(false);
      },
      (err) => {
        setBanner({ tone: 'error', text: err.message });
        setLoadingProducts(false);
      }
    );

    const unsubCats = subscribeCategories(
      (items) => setCustomCategories(items),
      () => {
        // Built-in categories remain active
      }
    );
    const unsubArticles = subscribeAdminCmsArticles(setCmsArticles, () => {});
    const unsubPages = subscribeAdminCmsPages(setCmsPages, () => {});
    const unsubSettings = subscribeWebsiteSettings(
      (general, homepage) => {
        setSiteGeneral(general);
        setSiteHomepage(homepage);
      },
      () => {}
    );
    const unsubNav = subscribeAdminNavigation(setNavItems, () => {});

    return () => {
      unsubProducts();
      unsubCats();
      unsubArticles();
      unsubPages();
      unsubSettings();
      unsubNav();
    };
  }, [authReady, user]);

  const loadInitialMedia = useCallback(async () => {
    if (!authReady || !isVerifiedAdminUser(user)) return;
    setLoadingMedia(true);
    try {
      const page = await fetchMediaLibraryPage({ pageSize: MEDIA_PAGE_SIZE });
      setMediaItems(page.items);
      setMediaCursor(page.lastDoc);
      setMediaHasMore(page.hasMore);
    } catch {
      // Errors handled silently on initial boot; Media tab shows Refresh button
    } finally {
      setLoadingMedia(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    loadInitialMedia();
  }, [loadInitialMedia]);

  const handleLoadMoreMedia = useCallback(async () => {
    if (!mediaHasMore || !mediaCursor || loadingMoreMedia) return;
    setLoadingMoreMedia(true);
    try {
      const page = await fetchMediaLibraryPage({
        pageSize: MEDIA_PAGE_SIZE,
        cursor: mediaCursor,
      });
      setMediaItems((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const next = page.items.filter((m) => !existingIds.has(m.id));
        return [...prev, ...next];
      });
      setMediaCursor(page.lastDoc);
      setMediaHasMore(page.hasMore);
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Failed to load more media assets.',
      });
    } finally {
      setLoadingMoreMedia(false);
    }
  }, [mediaHasMore, mediaCursor, loadingMoreMedia]);

  const handleMediaAdded = useCallback((asset: MediaAsset) => {
    setMediaItems((prev) => [asset, ...prev.filter((m) => m.id !== asset.id)]);
  }, []);

  const handleMediaUpdated = useCallback((asset: MediaAsset) => {
    setMediaItems((prev) => prev.map((m) => (m.id === asset.id ? asset : m)));
  }, []);

  const handleMediaDeleted = useCallback((id: string) => {
    setMediaItems((prev) => prev.filter((m) => m.id !== id));
  }, []);

  // Live preview computed pricing
  const previewSellingPrice = Number(form.sellingPrice) || 0;
  const previewOriginalPrice = Number(form.originalPrice) || 0;
  const previewRegular =
    previewOriginalPrice > previewSellingPrice && previewSellingPrice > 0
      ? previewOriginalPrice
      : previewSellingPrice;
  const previewDiscount = calculateDiscountPercent(previewRegular, previewSellingPrice);
  const previewPrimaryImg =
    form.galleryImages.find((i) => i.isPrimary)?.url || form.galleryImages[0]?.url || '';

  const draftProducts = useMemo(() => products.filter((p) => !p.published), [products]);
  const publishedCount = useMemo(() => products.filter((p) => p.published).length, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const base = activeTab === 'drafts' ? draftProducts : products;
    return base.filter((p) => {
      if (filterDepartment !== 'all' && p.category !== filterDepartment) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.subcategory || '').toLowerCase().includes(q) ||
        (p.productType || '').toLowerCase().includes(q) ||
        (p.storeCategory || '').toLowerCase().includes(q)
      );
    });
  }, [products, draftProducts, activeTab, searchQuery, filterDepartment]);

  const startNewProduct = () => {
    setForm(createEmptyForm());
    setImageUrlInput('');
    setShowUrlAdder(false);
    setShowOptionalDetails(false);
    setBanner(null);
    setActiveTab('editor');
  };

  const startEditProduct = async (product: Product) => {
    setBanner(null);
    setImageUrlInput('');
    setShowUrlAdder(false);

    let loadedImages: ProductGalleryDraft[] = [];
    try {
      const imgs = await fetchProductImages(product.id, true);
      loadedImages = imgs.map((i) => ({
        id: i.id,
        sourceType: i.sourceType,
        url: i.url,
        alt: i.alt,
        isPrimary: i.isPrimary,
      }));
    } catch {
      loadedImages = product.primaryImage
        ? [
            {
              sourceType: product.primaryImage.startsWith('https://') ? 'url' : 'upload',
              url: product.primaryImage,
              alt: product.name,
              isPrimary: true,
            },
          ]
        : [];
    }

    const hasDiscount = product.regularPrice > product.salePrice;

    setForm({
      existingProductId: product.id,
      existingOwnerUid: product.ownerUid,
      existingCreatedAtMs: product.createdAtMs,
      name: product.name,
      slug: product.slug,
      slugTouched: true,
      description: product.description,
      category: product.category,
      storeCategory: product.storeCategory || 'other',
      subcategory: product.subcategory || '',
      productType: product.productType || '',
      season: product.season || '',
      brand: product.brand || '',
      material: product.material || '',
      featuresInput: (product.features || []).join('\n'),
      collectionTag: product.collectionTag || '',
      fabricNote: product.fabricNote || '',
      colorsInput: product.colors.join(', '),
      sizesInput: product.sizes.join(', '),
      currency: product.currency || 'USD',
      sellingPrice: String(hasDiscount ? product.salePrice : product.regularPrice),
      originalPrice: hasDiscount ? String(product.regularPrice) : '',
      priceVerifiedDate: product.priceVerifiedDate || getTodayIso(),
      affiliateUrl: product.affiliateUrl || '',
      videoUrl: product.videoUrl || '',
      availability: product.availability,
      seoTitle: product.seoTitle || '',
      metaDescription: product.metaDescription || '',
      published: product.published,
      featured: product.featured,
      newArrival: product.newArrival,
      galleryImages: ensureSinglePrimary(loadedImages),
    });

    const hasOptional = Boolean(
      product.brand ||
        product.material ||
        product.season ||
        product.collectionTag ||
        product.fabricNote ||
        product.colors.length ||
        product.sizes.length ||
        (product.features && product.features.length) ||
        product.videoUrl ||
        product.seoTitle ||
        product.metaDescription
    );
    setShowOptionalDetails(hasOptional);
    setActiveTab('editor');
  };

  const processUploadedFiles = async (fileList: File[]) => {
    const validFiles = fileList.filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) {
      setBanner({ tone: 'error', text: 'Please select valid image files (JPG, PNG, or WebP).' });
      return;
    }

    const remainingSlots = MAX_IMAGES_PER_PRODUCT - form.galleryImages.length;
    if (remainingSlots <= 0) {
      setBanner({
        tone: 'error',
        text: `Maximum of ${MAX_IMAGES_PER_PRODUCT} images per product reached. Remove an image to add another.`,
      });
      return;
    }

    setUploadingImage(true);
    setBanner(null);

    try {
      const added: ProductGalleryDraft[] = [];
      let totalOrig = 0;
      let totalCompressed = 0;
      const warnings: string[] = [];

      for (const file of validFiles.slice(0, remainingSlots)) {
        const compressed = await compressImageForFirestore(file, 'products');
        totalOrig += compressed.originalBytes;
        totalCompressed += compressed.estimatedBinaryBytes;
        if (compressed.warning) warnings.push(compressed.warning);
        added.push({
          sourceType: 'upload',
          url: compressed.dataUri,
          alt: form.name.trim() || file.name.replace(/\.[^.]+$/, ''),
          isPrimary: false,
        });
      }

      setForm((prev) => ({
        ...prev,
        galleryImages: ensureSinglePrimary(
          [...prev.galleryImages, ...added].slice(0, MAX_IMAGES_PER_PRODUCT)
        ),
      }));

      const savedPct = totalOrig > 0 ? Math.max(0, Math.round((1 - totalCompressed / totalOrig) * 100)) : 0;
      const note = warnings.length > 0 ? ` Note: ${warnings[0]}` : '';
      setBanner({
        tone: 'success',
        text: `Compressed ${added.length} product image${added.length === 1 ? '' : 's'} for Firestore: ${formatByteSize(totalOrig)} → ${formatByteSize(totalCompressed)} (saved ${savedPct}%).${note}`,
      });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Image upload failed. Please try a smaller image file.',
      });
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    await processUploadedFiles(files);
  };

  const handleDropFiles = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFiles(false);
    const files = Array.from(e.dataTransfer.files || []);
    if (!files.length) return;
    await processUploadedFiles(files);
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed.startsWith('https://')) {
      setBanner({ tone: 'error', text: 'Image URL must start with https://.' });
      return;
    }
    if (form.galleryImages.length >= MAX_IMAGES_PER_PRODUCT) {
      setBanner({
        tone: 'error',
        text: `Maximum of ${MAX_IMAGES_PER_PRODUCT} images per product reached.`,
      });
      return;
    }
    setBanner(null);
    setForm((prev) => ({
      ...prev,
      galleryImages: ensureSinglePrimary([
        ...prev.galleryImages,
        {
          sourceType: 'url',
          url: trimmed,
          alt: prev.name.trim() || 'Product image',
          isPrimary: false,
        },
      ]),
    }));
    setImageUrlInput('');
  };

  const handleSetPrimaryImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      galleryImages: prev.galleryImages.map((img, idx) => ({
        ...img,
        isPrimary: idx === index,
      })),
    }));
  };

  const handleMoveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= form.galleryImages.length) return;
    setForm((prev) => {
      const copy = [...prev.galleryImages];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...prev, galleryImages: ensureSinglePrimary(copy) };
    });
  };

  const handleRemoveImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      galleryImages: ensureSinglePrimary(prev.galleryImages.filter((_, idx) => idx !== index)),
    }));
  };

  const handleSaveProduct = async (publishState: boolean) => {
    setBanner(null);

    if (form.name.trim().length < 2) {
      setBanner({ tone: 'error', text: 'Please enter a product title (at least 2 characters).' });
      return;
    }

    if (form.galleryImages.length === 0) {
      setBanner({ tone: 'error', text: 'Please upload at least one product image.' });
      return;
    }

    if (form.description.trim().length < 10) {
      setBanner({ tone: 'error', text: 'Please enter a product description (at least 10 characters).' });
      return;
    }

    const sellingNum = Number(form.sellingPrice);
    if (!Number.isFinite(sellingNum) || sellingNum <= 0) {
      setBanner({ tone: 'error', text: 'Please enter a valid product price greater than zero.' });
      return;
    }

    const rawOrig = form.originalPrice.trim();
    let regularPrice = sellingNum;
    let salePrice: number | null = null;
    if (rawOrig) {
      const origNum = Number(rawOrig);
      if (!Number.isFinite(origNum) || origNum <= 0) {
        setBanner({ tone: 'error', text: 'Original price must be a positive number when entered.' });
        return;
      }
      if (origNum < sellingNum) {
        setBanner({
          tone: 'error',
          text: 'Original price cannot be lower than the current product price.',
        });
        return;
      }
      regularPrice = origNum;
      salePrice = sellingNum;
    }

    const trimmedAffiliate = form.affiliateUrl.trim();
    if (publishState && !trimmedAffiliate) {
      setBanner({
        tone: 'error',
        text: 'Please paste your Amazon affiliate link before publishing.',
      });
      return;
    }
    if (trimmedAffiliate && !isValidAmazonAffiliateUrl(trimmedAffiliate)) {
      setBanner({
        tone: 'error',
        text: 'Amazon affiliate link must be a valid https:// URL.',
      });
      return;
    }
    if (form.videoUrl.trim() && !isValidVideoUrl(form.videoUrl.trim())) {
      setBanner({
        tone: 'error',
        text: 'Product video URL must start with https://.',
      });
      return;
    }

    const featuresList = form.featuresInput
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-•*]\s*/, '').trim().slice(0, 160))
      .filter(Boolean)
      .slice(0, 12);

    const combinedType = form.productType.trim() || form.subcategory.trim();
    const combinedSubcategory = form.subcategory.trim() || form.productType.trim();

    setSaving(true);
    try {
      await saveProductWithImages(
        {
          existingProductId: form.existingProductId,
          existingOwnerUid: form.existingOwnerUid,
          existingCreatedAtMs: form.existingCreatedAtMs,
          name: form.name,
          slug: form.slug || form.name,
          category: form.category,
          storeCategory: form.storeCategory || (form.category === 'fabrics' ? 'fabrics' : 'other'),
          subcategory: combinedSubcategory,
          productType: combinedType,
          season: form.season,
          brand: form.brand.trim(),
          material: form.material.trim(),
          features: featuresList,
          collectionTag: form.collectionTag,
          description: form.description,
          fabricNote: form.fabricNote,
          colors: sanitizeListTags(form.colorsInput, 20, 60),
          sizes: sanitizeListTags(form.sizesInput, 20, 40),
          currency: form.currency,
          regularPrice,
          salePrice,
          amazonProductUrl: '',
          affiliateUrl: trimmedAffiliate,
          videoUrl: form.videoUrl.trim(),
          priceVerifiedDate: form.priceVerifiedDate.trim(),
          availability: form.availability,
          published: publishState,
          featured: form.featured,
          newArrival: form.newArrival,
          seoTitle: form.seoTitle,
          metaDescription: form.metaDescription,
          images: ensureSinglePrimary(form.galleryImages),
        },
        products
      );

      setBanner({
        tone: 'success',
        text: publishState
          ? 'Product saved and published live to the store.'
          : 'Product saved as a private draft.',
      });
      setForm(createEmptyForm());
      setImageUrlInput('');
      setShowUrlAdder(false);
      setShowOptionalDetails(false);
      setActiveTab(publishState ? 'products' : 'drafts');
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Failed to save product.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (product: Product) => {
    setBanner(null);
    try {
      await toggleProductPublish(product, !product.published);
      setBanner({
        tone: 'success',
        text: !product.published
          ? `Published "${product.name}" to the store.`
          : `Unpublished "${product.name}" to drafts.`,
      });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not update product status.',
      });
    }
  };

  const handleConfirmDeleteProduct = async (productId: string) => {
    setBanner(null);
    try {
      await deleteProductWithImages(productId);
      setConfirmDeleteId(null);
      setBanner({ tone: 'success', text: 'Product deleted permanently.' });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not delete product.',
      });
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    setSavingCat(true);
    try {
      const targetSlug = editingCatSlug || catSlug || catName;
      await saveStoreCategory({
        name: catName,
        slug: targetSlug,
        description: catDescription,
        isUpdate: Boolean(editingCatSlug && customCategories.some((c) => c.slug === editingCatSlug)),
      });
      setBanner({
        tone: 'success',
        text: editingCatSlug ? 'Category updated.' : 'Category added.',
      });
      setCatName('');
      setCatSlug('');
      setCatDescription('');
      setEditingCatSlug(null);
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not save category.',
      });
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    setBanner(null);
    try {
      await deleteStoreCategory(categoryId);
      setConfirmDeleteCatId(null);
      setBanner({ tone: 'success', text: 'Custom category removed.' });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not delete category.',
      });
    }
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    onNavigate('home');
  };

  if (!authReady || !isVerifiedAdminUser(user)) {
    return (
      <div className="min-h-screen bg-[#0F1115] text-white flex items-center justify-center p-6 text-sm">
        Verifying admin access...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#0F1115] flex flex-col">
      {/* Admin Header */}
      <header className="sticky top-0 z-30 bg-[#0F1115] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-lg sm:text-xl font-sans-display font-bold tracking-[0.04em] whitespace-nowrap">
              ELITE <span className="text-[#E0313F]">FABRICS</span>
            </span>
            <span className="hidden sm:inline text-xs text-slate-400 border-l border-slate-700 pl-3 font-medium">
              Admin Dashboard
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white border border-slate-700 hover:border-slate-500 rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View Store</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-3 py-2 text-xs font-semibold bg-[#C81E2B] hover:bg-[#A61722] text-white rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Dashboard Navigation */}
        <div className="bg-white border border-slate-200 rounded-xl p-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {[
              { key: 'overview' as SellerTab, label: 'Overview', icon: LayoutDashboard },
              { key: 'products' as SellerTab, label: `Products (${products.length})`, icon: Package },
              { key: 'drafts' as SellerTab, label: `Drafts (${draftProducts.length})`, icon: FileText },
              { key: 'categories' as SellerTab, label: 'Categories', icon: Layers },
              { key: 'articles' as SellerTab, label: `Articles (${cmsArticles.length})`, icon: BookOpen },
              { key: 'pages' as SellerTab, label: `Pages (${cmsPages.length})`, icon: Globe },
              { key: 'homepage' as SellerTab, label: 'Homepage', icon: LayoutDashboard },
              { key: 'navigation' as SellerTab, label: 'Menus', icon: Menu },
              { key: 'media' as SellerTab, label: `Media (${mediaItems.length})`, icon: ImageIcon },
              { key: 'settings' as SellerTab, label: 'Site & SEO', icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0F1115] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={startNewProduct}
              className={`px-3 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'editor'
                  ? 'bg-[#C81E2B] text-white'
                  : 'bg-[#C81E2B]/10 text-[#C81E2B] hover:bg-[#C81E2B] hover:text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{form.existingProductId && activeTab === 'editor' ? 'Edit Product' : 'Add Product'}</span>
            </button>
          </div>
        </div>

        {/* Status Banner */}
        {banner && (
          <div
            className={`p-3.5 rounded-lg border text-xs sm:text-sm flex items-start justify-between gap-3 ${
              banner.tone === 'success'
                ? 'bg-slate-50 border-[#1E3A5F]/40 text-[#1E3A5F]'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div className="flex items-start gap-2">
              {banner.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#C81E2B]" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TABS: VIEW ALL PRODUCTS & DRAFTS */}
        {(activeTab === 'products' || activeTab === 'drafts') && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products by title, type, brand, or URL slug..."
                  className="w-full min-h-[40px] pl-9 pr-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md focus:outline-hidden focus:border-[#1E3A5F]"
                />
              </div>
              <select
                value={filterDepartment}
                onChange={(e) => setFilterDepartment(e.target.value as 'all' | ProductCategory)}
                className="min-h-[40px] px-3 text-xs font-semibold bg-[#F8F9FB] border border-slate-300 rounded-md"
              >
                <option value="all">All Categories</option>
                <option value="women">Women</option>
                <option value="men">Men</option>
                <option value="children">Children</option>
                <option value="fabrics">Fabrics</option>
              </select>
            </div>

            {loadingProducts ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
                Loading products...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
                <Package className="w-8 h-8 text-slate-400 mx-auto" />
                <h2 className="text-lg font-serif-heading font-bold text-[#0F1115]">
                  {activeTab === 'drafts'
                    ? 'No draft products'
                    : products.length === 0
                      ? 'No products added yet'
                      : 'No matching products'}
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  {activeTab === 'drafts'
                    ? 'Products saved as Draft remain hidden from visitors until you publish them.'
                    : products.length === 0
                      ? 'Click Add New Product to manually upload images, enter details, and publish your first affiliate listing.'
                      : 'Try clearing your search or category filter.'}
                </p>
                {products.length === 0 && (
                  <button
                    type="button"
                    onClick={startNewProduct}
                    className="px-5 py-2.5 bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-bold uppercase tracking-wider rounded-md inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Product</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[780px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Category / Type</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredProducts.map((p) => {
                      const discount = calculateDiscountPercent(p.regularPrice, p.salePrice);
                      const activePrice = discount > 0 ? p.salePrice : p.regularPrice;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {p.primaryImage ? (
                                <img
                                  src={p.primaryImage}
                                  alt={p.name}
                                  referrerPolicy="no-referrer"
                                  className="w-12 h-14 rounded object-cover border border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="w-12 h-14 rounded bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                                  <ImageIcon className="w-4 h-4 text-slate-400" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="font-semibold text-[#0F1115] truncate max-w-[260px]">
                                  {p.name}
                                </div>
                                <div className="text-xs text-slate-500 truncate max-w-[260px]">
                                  {p.imageCount} {p.imageCount === 1 ? 'image' : 'images'} · /product/{p.slug}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            <div className="font-semibold text-[#0F1115]">
                              {CATEGORY_LABELS[p.category]}
                            </div>
                            <div>
                              {p.subcategory || p.productType || getStoreCategoryLabel(p.storeCategory, allCategories)}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-tabular text-xs">
                            <div className="font-bold text-[#0F1115]">
                              {formatCurrencyPrice(activePrice, p.currency)}
                            </div>
                            {discount > 0 && (
                              <div className="text-slate-400">
                                <span className="line-through mr-1">
                                  {formatCurrencyPrice(p.regularPrice, p.currency)}
                                </span>
                                <span className="text-[#C81E2B] font-semibold">-{discount}%</span>
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs font-semibold ${
                                p.published ? 'text-[#1E3A5F]' : 'text-slate-500'
                              }`}
                            >
                              {p.published ? 'Published' : 'Draft'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              {p.published && (
                                <a
                                  href={`/product/${p.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="View live product page"
                                  className="p-2 text-slate-500 hover:text-[#1E3A5F] border border-slate-200 rounded-md"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => startEditProduct(p)}
                                title="Edit product"
                                className="p-2 text-slate-700 hover:text-[#0F1115] border border-slate-200 rounded-md cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTogglePublish(p)}
                                title={p.published ? 'Unpublish (move to Draft)' : 'Publish live'}
                                className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:text-[#1E3A5F] border border-slate-200 rounded-md inline-flex items-center gap-1 cursor-pointer"
                              >
                                {p.published ? (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5" />
                                    <span className="hidden xl:inline">Unpublish</span>
                                  </>
                                ) : (
                                  <>
                                    <Eye className="w-3.5 h-3.5" />
                                    <span className="hidden xl:inline">Publish</span>
                                  </>
                                )}
                              </button>
                              {confirmDeleteId === p.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleConfirmDeleteProduct(p.id)}
                                    className="px-2.5 py-1.5 bg-[#C81E2B] text-white text-[11px] font-bold rounded cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1.5 bg-slate-100 text-slate-700 text-[11px] font-semibold rounded cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(p.id)}
                                  title="Delete product"
                                  className="p-2 text-red-600 hover:bg-red-50 border border-red-200 rounded-md cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB: MANUAL ADD / EDIT PRODUCT */}
        {activeTab === 'editor' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-6">
              {/* Core Manual Product Form */}
              <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h1 className="text-xl font-serif-heading font-bold text-[#0F1115]">
                      {form.existingProductId ? 'Edit Product' : 'Add New Product'}
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Manually enter your product details, upload multiple images, and save directly to the database.
                    </p>
                  </div>
                  {form.existingProductId && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('products')}
                      className="text-xs font-semibold text-[#1E3A5F] hover:text-[#C81E2B] cursor-pointer self-start sm:self-auto"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                {/* Product Title */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#0F1115]" htmlFor="prod-title">
                    Product Title <span className="text-[#C81E2B]">*</span>
                  </label>
                  <input
                    id="prod-title"
                    type="text"
                    value={form.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name: val,
                        slug: prev.slugTouched ? prev.slug : slugifyProductName(val),
                      }));
                    }}
                    placeholder="e.g., Women's Relaxed Fit Linen Midi Dress"
                    className="w-full min-h-[42px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md focus:outline-hidden focus:border-[#1E3A5F]"
                  />
                </div>

                {/* Product Images (Multiple Uploads) */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-[#0F1115]">
                      Product Images <span className="text-[#C81E2B]">*</span>{' '}
                      <span className="font-normal text-slate-500">
                        ({form.galleryImages.length}/{MAX_IMAGES_PER_PRODUCT} uploaded)
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowUrlAdder((prev) => !prev)}
                      className="text-xs font-semibold text-[#1E3A5F] hover:text-[#C81E2B] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{showUrlAdder ? 'Hide URL Option' : 'Or add image by HTTPS URL'}</span>
                    </button>
                  </div>

                  {/* Multi-File Upload Dropzone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingFiles(true);
                    }}
                    onDragLeave={() => setIsDraggingFiles(false)}
                    onDrop={handleDropFiles}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                      isDraggingFiles
                        ? 'border-[#C81E2B] bg-red-50/40'
                        : 'border-slate-300 bg-[#F8F9FB] hover:border-[#1E3A5F] hover:bg-slate-50'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleUploadFiles}
                      className="hidden"
                    />
                    <Upload className="w-6 h-6 text-[#1E3A5F] mx-auto mb-2" />
                    <p className="text-sm font-semibold text-[#0F1115]">
                      {uploadingImage ? 'Compressing & preparing images...' : 'Click to upload or drag & drop product photos'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Select multiple JPG, PNG, or WebP files (up to {MAX_IMAGES_PER_PRODUCT}). Saved permanently with this product.
                    </p>
                  </div>

                  {/* Optional HTTPS Image URL Adder */}
                  {showUrlAdder && (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={imageUrlInput}
                        onChange={(e) => setImageUrlInput(e.target.value)}
                        placeholder="https://example.com/product-photo.jpg"
                        className="flex-1 min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md focus:outline-hidden focus:border-[#1E3A5F]"
                      />
                      <button
                        type="button"
                        onClick={handleAddImageUrl}
                        className="min-h-[40px] px-4 bg-[#1E3A5F] hover:bg-[#0F1115] text-white text-xs font-semibold rounded-md cursor-pointer transition-colors"
                      >
                        Add Image URL
                      </button>
                    </div>
                  )}

                  {/* Uploaded / Added Gallery Preview Grid */}
                  {form.galleryImages.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                      {form.galleryImages.map((img, idx) => (
                        <div
                          key={img.id || `${idx}-${img.url.slice(0, 24)}`}
                          className={`rounded-lg border overflow-hidden bg-white flex flex-col ${
                            img.isPrimary ? 'border-[#C81E2B] ring-1 ring-[#C81E2B]' : 'border-slate-200'
                          }`}
                        >
                          <div className="relative aspect-[4/5] bg-slate-100">
                            <img
                              src={img.url}
                              alt={img.alt || `Product photo ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            {img.isPrimary && (
                              <span className="absolute top-1.5 left-1.5 px-2 py-0.5 bg-[#C81E2B] text-white text-[10px] font-bold uppercase tracking-wider rounded-sm">
                                Primary
                              </span>
                            )}
                          </div>
                          <div className="p-1.5 flex items-center justify-between gap-1 bg-slate-50 border-t border-slate-200">
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => handleSetPrimaryImage(idx)}
                                title={img.isPrimary ? 'Primary image' : 'Set as primary image'}
                                className={`p-1 rounded cursor-pointer ${
                                  img.isPrimary
                                    ? 'text-[#C81E2B]'
                                    : 'text-slate-500 hover:text-[#0F1115]'
                                }`}
                              >
                                <Star className={`w-3.5 h-3.5 ${img.isPrimary ? 'fill-current' : ''}`} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveImage(idx, -1)}
                                disabled={idx === 0}
                                title="Move earlier"
                                className="p-1 text-slate-500 hover:text-[#0F1115] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveImage(idx, 1)}
                                disabled={idx === form.galleryImages.length - 1}
                                title="Move later"
                                className="p-1 text-slate-500 hover:text-[#0F1115] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(idx)}
                              title="Remove image"
                              className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Product Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#0F1115]" htmlFor="prod-desc">
                    Product Description <span className="text-[#C81E2B]">*</span>
                  </label>
                  <textarea
                    id="prod-desc"
                    rows={5}
                    value={form.description}
                    onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Write a clear, helpful description covering fit, material, occasions, and care details..."
                    className="w-full p-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md focus:outline-hidden focus:border-[#1E3A5F]"
                  />
                </div>

                {/* Category & Product Type / Subcategory */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#0F1115]" htmlFor="prod-cat">
                      Product Category <span className="text-[#C81E2B]">*</span>
                    </label>
                    <select
                      id="prod-cat"
                      value={form.category}
                      onChange={(e) => {
                        const nextCat = e.target.value as ProductCategory;
                        setForm((prev) => ({
                          ...prev,
                          category: nextCat,
                          storeCategory: nextCat === 'fabrics' ? 'fabrics' : prev.storeCategory,
                        }));
                      }}
                      className="w-full min-h-[42px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md focus:outline-hidden focus:border-[#1E3A5F]"
                    >
                      <option value="women">Women</option>
                      <option value="men">Men</option>
                      <option value="children">Children</option>
                      {form.category === 'fabrics' && <option value="fabrics">Fabrics (Legacy)</option>}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#0F1115]" htmlFor="prod-type">
                      Product Type / Subcategory
                    </label>
                    <input
                      id="prod-type"
                      type="text"
                      value={form.subcategory}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          subcategory: e.target.value,
                          productType: e.target.value,
                        }))
                      }
                      placeholder="e.g., Dresses, Linen Shirts, Winter Coats"
                      className="w-full min-h-[42px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md focus:outline-hidden focus:border-[#1E3A5F]"
                    />
                  </div>
                </div>

                {/* Pricing Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#0F1115]" htmlFor="prod-currency">
                      Currency
                    </label>
                    <select
                      id="prod-currency"
                      value={form.currency}
                      onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value as ProductCurrency }))}
                      className="w-full min-h-[42px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md focus:outline-hidden focus:border-[#1E3A5F]"
                    >
                      {CURRENCY_OPTIONS.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#0F1115]" htmlFor="prod-price">
                      Product Price <span className="text-[#C81E2B]">*</span>
                    </label>
                    <input
                      id="prod-price"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.sellingPrice}
                      onChange={(e) => setForm((prev) => ({ ...prev, sellingPrice: e.target.value }))}
                      placeholder="49.99"
                      className="w-full min-h-[42px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md font-tabular focus:outline-hidden focus:border-[#1E3A5F]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#0F1115]" htmlFor="prod-orig-price">
                      Original Price <span className="font-normal text-slate-500">(Optional)</span>
                    </label>
                    <input
                      id="prod-orig-price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.originalPrice}
                      onChange={(e) => setForm((prev) => ({ ...prev, originalPrice: e.target.value }))}
                      placeholder="69.99"
                      className="w-full min-h-[42px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md font-tabular focus:outline-hidden focus:border-[#1E3A5F]"
                    />
                  </div>
                </div>

                {previewDiscount > 0 && (
                  <p className="text-xs font-semibold text-[#C81E2B] font-tabular">
                    Discount automatically calculated: {previewDiscount}% OFF (strikethrough{' '}
                    {formatCurrencyPrice(previewRegular, form.currency)})
                  </p>
                )}

                {/* Amazon Affiliate Link */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#0F1115]" htmlFor="prod-affiliate">
                    Amazon Affiliate Link <span className="text-[#C81E2B]">*</span>
                  </label>
                  <input
                    id="prod-affiliate"
                    type="url"
                    value={form.affiliateUrl}
                    onChange={(e) => setForm((prev) => ({ ...prev, affiliateUrl: e.target.value }))}
                    placeholder="https://amzn.to/... or https://www.amazon.com/dp/...?tag=yourtag-20"
                    className="w-full min-h-[42px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md focus:outline-hidden focus:border-[#1E3A5F]"
                  />
                  <p className="text-[11px] text-slate-500">
                    Saved exactly as entered without modification. Shoppers clicking Shop Now go directly to this link.
                  </p>
                </div>

                {/* Product Status (Published / Draft) */}
                <div className="space-y-2 pt-1">
                  <span className="text-xs font-semibold text-[#0F1115] block">
                    Product Status
                  </span>
                  <div className="grid grid-cols-2 gap-3 max-w-md">
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, published: true }))}
                      className={`min-h-[42px] px-4 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                        form.published
                          ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                          : 'bg-[#F8F9FB] text-slate-700 border-slate-300 hover:border-[#0F1115]'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Published</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, published: false }))}
                      className={`min-h-[42px] px-4 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                        !form.published
                          ? 'bg-[#0F1115] text-white border-[#0F1115]'
                          : 'bg-[#F8F9FB] text-slate-700 border-slate-300 hover:border-[#0F1115]'
                      }`}
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Draft</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Optional Merchandising, Attributes & SEO Accordion */}
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowOptionalDetails((prev) => !prev)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <div>
                    <h2 className="text-sm font-serif-heading font-bold text-[#0F1115]">
                      Additional Details, Collections &amp; SEO (Optional)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Collection placement, colors, sizes, brand, material, fabric notes, video URL, and SEO slug.
                    </p>
                  </div>
                  {showOptionalDetails ? (
                    <ChevronUp className="w-4 h-4 text-slate-600 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                </button>

                {showOptionalDetails && (
                  <div className="p-5 sm:p-6 space-y-4 border-t border-slate-200">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#0F1115]">Collection</label>
                        <select
                          value={form.storeCategory}
                          onChange={(e) => setForm((prev) => ({ ...prev, storeCategory: e.target.value }))}
                          className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                        >
                          {allCategories.map((cat) => (
                            <option key={cat.slug} value={cat.slug}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#0F1115]">Season</label>
                        <select
                          value={form.season}
                          onChange={(e) => setForm((prev) => ({ ...prev, season: e.target.value as ProductSeason }))}
                          className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                        >
                          {SEASON_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#0F1115]">Brand</label>
                        <input
                          type="text"
                          value={form.brand}
                          onChange={(e) => setForm((prev) => ({ ...prev, brand: e.target.value }))}
                          placeholder="Optional brand name"
                          className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#0F1115]">Material / Fabric</label>
                        <input
                          type="text"
                          value={form.material}
                          onChange={(e) => setForm((prev) => ({ ...prev, material: e.target.value }))}
                          placeholder="e.g., 100% Organic Cotton"
                          className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#0F1115]">Colors (comma separated)</label>
                        <input
                          type="text"
                          value={form.colorsInput}
                          onChange={(e) => setForm((prev) => ({ ...prev, colorsInput: e.target.value }))}
                          placeholder="Black, Navy, Ivory"
                          className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#0F1115]">Sizes (comma separated)</label>
                        <input
                          type="text"
                          value={form.sizesInput}
                          onChange={(e) => setForm((prev) => ({ ...prev, sizesInput: e.target.value }))}
                          placeholder="S, M, L, XL"
                          className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#0F1115]">Collection Tag</label>
                        <input
                          type="text"
                          value={form.collectionTag}
                          onChange={(e) => setForm((prev) => ({ ...prev, collectionTag: e.target.value }))}
                          placeholder="e.g., Spring Edit"
                          className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#0F1115]">Availability</label>
                        <select
                          value={form.availability}
                          onChange={(e) => setForm((prev) => ({ ...prev, availability: e.target.value as ProductAvailability }))}
                          className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                        >
                          <option value="check_amazon">Check Availability on Amazon</option>
                          <option value="in_stock">In Stock</option>
                          <option value="out_of_stock">Currently Out of Stock</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#0F1115]">Key Features (one per line)</label>
                      <textarea
                        rows={3}
                        value={form.featuresInput}
                        onChange={(e) => setForm((prev) => ({ ...prev, featuresInput: e.target.value }))}
                        placeholder="Breathable midweight weave&#10;Machine washable cold&#10;Tailored relaxed fit"
                        className="w-full p-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#0F1115]">Fabric &amp; Care Note</label>
                      <textarea
                        rows={2}
                        value={form.fabricNote}
                        onChange={(e) => setForm((prev) => ({ ...prev, fabricNote: e.target.value }))}
                        placeholder="Short textile insight about weave, drape, or seasonal comfort..."
                        className="w-full p-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#0F1115]">Product Video URL (HTTPS)</label>
                        <input
                          type="url"
                          value={form.videoUrl}
                          onChange={(e) => setForm((prev) => ({ ...prev, videoUrl: e.target.value }))}
                          placeholder="https://youtube.com/... or .mp4"
                          className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#0F1115]">Price Verified Date</label>
                        <input
                          type="date"
                          value={form.priceVerifiedDate}
                          onChange={(e) => setForm((prev) => ({ ...prev, priceVerifiedDate: e.target.value }))}
                          className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#0F1115]">URL Slug</label>
                        <input
                          type="text"
                          value={form.slug}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              slug: slugifyProductName(e.target.value),
                              slugTouched: true,
                            }))
                          }
                          placeholder="womens-linen-midi-dress"
                          className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#0F1115]">SEO Title</label>
                        <input
                          type="text"
                          value={form.seoTitle}
                          onChange={(e) => setForm((prev) => ({ ...prev, seoTitle: e.target.value }))}
                          placeholder="Leave blank to use product title"
                          className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#0F1115]">Meta Description</label>
                      <textarea
                        rows={2}
                        value={form.metaDescription}
                        onChange={(e) => setForm((prev) => ({ ...prev, metaDescription: e.target.value }))}
                        placeholder="Optional search snippet (defaults to the first 155 characters of your description)"
                        className="w-full p-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                      />
                    </div>

                    <div className="flex flex-wrap gap-5 pt-2">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F1115] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.featured}
                          onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
                          className="w-4 h-4 accent-[#C81E2B]"
                        />
                        <span>Show in Featured Products</span>
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F1115] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.newArrival}
                          onChange={(e) => setForm((prev) => ({ ...prev, newArrival: e.target.checked }))}
                          className="w-4 h-4 accent-[#1E3A5F]"
                        />
                        <span>Show in Latest Arrivals</span>
                      </label>
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Right Sticky Column: Live Card Preview & Save Actions */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-[#0F1115]">
                  <span>Store Card Preview</span>
                  <span className={form.published ? 'text-[#1E3A5F]' : 'text-slate-500'}>
                    {form.published ? 'Published' : 'Draft'}
                  </span>
                </div>
                <div className="relative aspect-[4/5] bg-slate-100">
                  {previewPrimaryImg ? (
                    <img
                      src={previewPrimaryImg}
                      alt={form.name || 'Product preview'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs gap-2 p-6 text-center">
                      <ImageIcon className="w-7 h-7" />
                      <span>Upload an image to see your live preview</span>
                    </div>
                  )}
                  {previewDiscount > 0 && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#C81E2B] text-white text-[11px] font-bold rounded-sm font-tabular">
                      -{previewDiscount}%
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E3A5F]">
                    {CATEGORY_LABELS[form.category]}
                    {form.subcategory ? ` · ${form.subcategory}` : ''}
                  </p>
                  <h3 className="font-sans-display font-bold text-sm text-[#0F1115] line-clamp-2 min-h-[2.5rem]">
                    {form.name || 'Your product title appears here'}
                  </h3>
                  <div className="flex items-baseline gap-2 font-tabular">
                    <span className="text-lg font-bold text-[#0F1115]">
                      {previewSellingPrice > 0
                        ? formatCurrencyPrice(previewSellingPrice, form.currency)
                        : '$0.00'}
                    </span>
                    {previewDiscount > 0 && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatCurrencyPrice(previewRegular, form.currency)}
                      </span>
                    )}
                  </div>
                  <div className="pt-1">
                    <div className="w-full min-h-[38px] bg-[#C81E2B] text-white text-[11px] font-bold uppercase tracking-wider rounded-md flex items-center justify-center">
                      Shop Now (Product Page)
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                <button
                  type="button"
                  disabled={saving || uploadingImage}
                  onClick={() => handleSaveProduct(form.published)}
                  className="w-full min-h-[46px] px-4 bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-bold uppercase tracking-wider rounded-md cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {saving
                    ? 'Saving...'
                    : form.existingProductId
                      ? form.published
                        ? 'Update & Keep Published'
                        : 'Update Draft'
                      : form.published
                        ? 'Save & Publish Product'
                        : 'Save as Draft'}
                </button>
                <button
                  type="button"
                  disabled={saving || uploadingImage}
                  onClick={() => handleSaveProduct(!form.published)}
                  className="w-full min-h-[42px] px-4 bg-[#F8F9FB] hover:bg-slate-100 text-[#0F1115] border border-slate-300 text-xs font-semibold rounded-md cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {form.published ? 'Save as Draft Instead' : 'Save & Publish Live Instead'}
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* TAB: MANAGE CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveCategory}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
            >
              <h2 className="text-lg font-serif-heading font-bold text-[#0F1115]">
                {editingCatSlug ? 'Edit Collection Category' : 'Add Collection Category'}
              </h2>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F1115]">Category Name</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCatName(val);
                    if (!editingCatSlug) setCatSlug(slugifyProductName(val));
                  }}
                  placeholder="e.g., Formal Wear"
                  className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F1115]">Slug</label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingCatSlug)}
                  value={catSlug}
                  onChange={(e) => setCatSlug(slugifyProductName(e.target.value))}
                  placeholder="formal-wear"
                  className="w-full min-h-[40px] px-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md font-mono disabled:opacity-60"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F1115]">Description</label>
                <textarea
                  rows={3}
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  placeholder="Short description shown on the collection page."
                  className="w-full p-3 text-sm bg-[#F8F9FB] border border-slate-300 rounded-md"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={savingCat}
                  className="flex-1 min-h-[42px] bg-[#0F1115] hover:bg-[#C81E2B] text-white text-xs font-bold uppercase tracking-wider rounded-md cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {savingCat ? 'Saving...' : editingCatSlug ? 'Update Category' : 'Add Category'}
                </button>
                {editingCatSlug && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatSlug(null);
                      setCatName('');
                      setCatSlug('');
                      setCatDescription('');
                    }}
                    className="px-4 min-h-[42px] border border-slate-300 text-xs font-semibold rounded-md cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="text-sm font-serif-heading font-bold text-[#0F1115]">
                  Existing Collections ({allCategories.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {allCategories.map((cat) => (
                  <div key={cat.slug} className="p-4 flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-[#0F1115]">{cat.name}</span>
                        {cat.isDefault && (
                          <span className="text-[11px] font-medium text-[#1E3A5F]">Built-in</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-mono">/collections/{cat.slug}</p>
                      {cat.description && (
                        <p className="text-xs text-slate-600">{cat.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatSlug(cat.slug);
                          setCatName(cat.name);
                          setCatSlug(cat.slug);
                          setCatDescription(cat.description || '');
                        }}
                        className="p-2 text-slate-700 hover:text-[#0F1115] border border-slate-200 rounded-md cursor-pointer"
                        title="Edit category"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {!cat.isDefault && (
                        confirmDeleteCatId === cat.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat.id)}
                              className="px-2 py-1 bg-[#C81E2B] text-white text-[11px] font-bold rounded cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatId(null)}
                              className="px-2 py-1 bg-slate-100 text-slate-700 text-[11px] font-semibold rounded cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCatId(cat.id)}
                            className="p-2 text-red-600 hover:bg-red-50 border border-red-200 rounded-md cursor-pointer"
                            title="Delete custom category"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB: CMS OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="bg-[#0F1115] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F87171]">
                  Hybrid CMS Control Center
                </span>
                <h1 className="text-2xl sm:text-3xl font-serif-heading font-bold">
                  Elite Fabrics Admin Dashboard
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                  Manage products, articles, pages, homepage banners, menus, media, footer, and SEO live in Firestore—no coding or GitHub deployment required.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('articles')}
                className="px-5 py-3 bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-bold uppercase tracking-wider rounded-md cursor-pointer whitespace-nowrap"
              >
                Manage Articles
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Products Live', value: publishedCount, sub: `${draftProducts.length} drafts`, tab: 'products' as SellerTab },
                { label: 'CMS Articles', value: cmsArticles.filter((a) => a.published).length, sub: `${cmsArticles.filter((a) => !a.published).length} drafts`, tab: 'articles' as SellerTab },
                { label: 'Custom Pages', value: cmsPages.filter((p) => p.published).length, sub: `${cmsPages.length} total`, tab: 'pages' as SellerTab },
                { label: 'Categories', value: allCategories.length, sub: `${customCategories.length} custom`, tab: 'categories' as SellerTab },
                { label: 'Media Assets', value: `${mediaItems.length}${mediaHasMore ? '+' : ''}`, sub: 'Firestore + URLs', tab: 'media' as SellerTab },
              ].map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => setActiveTab(stat.tab)}
                  className="bg-white border border-slate-200 hover:border-[#0F1115] rounded-xl p-5 text-left transition-colors cursor-pointer"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{stat.label}</p>
                  <p className="text-3xl font-bold text-[#0F1115] font-tabular mt-1">{stat.value}</p>
                  <p className="text-xs text-slate-500 mt-1">{stat.sub}</p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { title: 'Edit Homepage Banners & Text', desc: 'Change hero headlines, images, collection cards, and section toggles live.', tab: 'homepage' as SellerTab },
                { title: 'Write or Import Articles', desc: 'Publish rich-text guides immediately or import any of the 77 existing articles.', tab: 'articles' as SellerTab },
                { title: 'Upload & Organize Media', desc: 'Manage article images, product photos, banners, and brand logos.', tab: 'media' as SellerTab },
                { title: 'Customize Menus & Footer', desc: 'Reorder header/footer navigation links without editing code.', tab: 'navigation' as SellerTab },
                { title: 'Site Logo, Contact & SEO', desc: 'Update logo, WhatsApp number, footer copy, and global meta defaults.', tab: 'settings' as SellerTab },
                { title: 'Add Affiliate Product', desc: 'Manually add products, pricing, gallery images, and Amazon links.', action: startNewProduct },
              ].map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => (card.action ? card.action() : setActiveTab(card.tab!))}
                  className="bg-white border border-slate-200 hover:border-[#C81E2B] rounded-xl p-5 text-left space-y-1.5 transition-colors cursor-pointer"
                >
                  <h3 className="text-sm font-bold text-[#0F1115]">{card.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* TAB: ARTICLES CMS */}
        {activeTab === 'articles' && (
          <ArticlesManagerTab
            articles={cmsArticles}
            mediaItems={mediaItems}
            hasMoreMedia={mediaHasMore}
            loadingMoreMedia={loadingMoreMedia}
            onLoadMoreMedia={handleLoadMoreMedia}
            onMediaAdded={handleMediaAdded}
            onNotify={(tone, text) => setBanner({ tone, text })}
          />
        )}

        {/* TAB: PAGES CMS */}
        {activeTab === 'pages' && (
          <PagesManagerTab
            pages={cmsPages}
            mediaItems={mediaItems}
            hasMoreMedia={mediaHasMore}
            loadingMoreMedia={loadingMoreMedia}
            onLoadMoreMedia={handleLoadMoreMedia}
            onMediaAdded={handleMediaAdded}
            onNotify={(tone, text) => setBanner({ tone, text })}
          />
        )}

        {/* TAB: HOMEPAGE EDITOR */}
        {activeTab === 'homepage' && (
          <HomepageEditorTab
            homepage={siteHomepage}
            mediaItems={mediaItems}
            hasMoreMedia={mediaHasMore}
            loadingMoreMedia={loadingMoreMedia}
            onLoadMoreMedia={handleLoadMoreMedia}
            onMediaAdded={handleMediaAdded}
            onNotify={(tone, text) => setBanner({ tone, text })}
          />
        )}

        {/* TAB: NAVIGATION MENUS */}
        {activeTab === 'navigation' && (
          <NavigationManagerTab
            items={navItems}
            onNotify={(tone, text) => setBanner({ tone, text })}
          />
        )}

        {/* TAB: MEDIA LIBRARY */}
        {activeTab === 'media' && (
          <MediaLibraryTab
            mediaItems={mediaItems}
            hasMore={mediaHasMore}
            loading={loadingMedia}
            loadingMore={loadingMoreMedia}
            onLoadMore={handleLoadMoreMedia}
            onRefresh={loadInitialMedia}
            onMediaAdded={handleMediaAdded}
            onMediaUpdated={handleMediaUpdated}
            onMediaDeleted={handleMediaDeleted}
            onNotify={(tone, text) => setBanner({ tone, text })}
          />
        )}

        {/* TAB: SITE & SEO SETTINGS */}
        {activeTab === 'settings' && (
          <SiteSettingsTab
            settings={siteGeneral}
            mediaItems={mediaItems}
            hasMoreMedia={mediaHasMore}
            loadingMoreMedia={loadingMoreMedia}
            onLoadMoreMedia={handleLoadMoreMedia}
            onMediaAdded={handleMediaAdded}
            onNotify={(tone, text) => setBanner({ tone, text })}
          />
        )}
      </main>
    </div>
  );
};
