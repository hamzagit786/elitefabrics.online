import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, isVerifiedAdminUser, OperationType } from '../firebase';
import {
  Product,
  ProductAvailability,
  ProductCategory,
  ProductCurrency,
  ProductImageItem,
  ProductSeason,
  StoreCategoryItem,
} from '../types';
import {
  calculateDiscountPercent,
  createThumbnailFromSource,
  isValidAmazonAffiliateUrl,
  isValidVideoUrl,
  slugifyProductName,
} from '../utils/storeHelpers';

export interface ProductGalleryDraft {
  id?: string;
  sourceType: 'upload' | 'url';
  url: string;
  alt: string;
  isPrimary: boolean;
}

export interface SaveProductInput {
  existingProductId?: string;
  existingCreatedAtMs?: number;
  existingOwnerUid?: string;
  name: string;
  slug: string;
  category: ProductCategory;
  storeCategory?: string;
  collectionTag: string;
  description: string;
  fabricNote: string;
  subcategory?: string;
  productType?: string;
  season?: ProductSeason;
  brand?: string;
  material?: string;
  features?: string[];
  colors: string[];
  sizes: string[];
  currency: ProductCurrency;
  regularPrice: number;
  salePrice?: number | null;
  amazonProductUrl?: string;
  affiliateUrl: string;
  videoUrl?: string;
  priceVerifiedDate?: string;
  availability: ProductAvailability;
  published: boolean;
  featured: boolean;
  newArrival: boolean;
  seoTitle: string;
  metaDescription: string;
  images: ProductGalleryDraft[];
}

function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts) {
    return Number((ts as { seconds: number }).seconds) * 1000;
  }
  return 0;
}

function mapDocToProduct(id: string, data: Record<string, any>): Product {
  const regularPrice = Number(data.regularPrice) || 0;
  const rawSale = Number(data.salePrice) || regularPrice;
  const salePrice = rawSale > 0 && rawSale <= regularPrice ? rawSale : regularPrice;
  const discountPercent = calculateDiscountPercent(regularPrice, salePrice);

  return {
    id,
    slug: String(data.slug || ''),
    name: String(data.name || ''),
    category: (data.category as ProductCategory) || 'women',
    storeCategory: data.storeCategory ? String(data.storeCategory) : 'other',
    collectionTag: String(data.collectionTag || ''),
    description: String(data.description || ''),
    fabricNote: String(data.fabricNote || ''),
    subcategory: data.subcategory ? String(data.subcategory) : '',
    productType: data.productType ? String(data.productType) : '',
    season: (['Summer', 'Winter', 'All Season'].includes(String(data.season || '')) ? String(data.season) : '') as ProductSeason,
    brand: data.brand ? String(data.brand) : '',
    material: data.material ? String(data.material) : '',
    features: Array.isArray(data.features) ? data.features.map(String).filter(Boolean).slice(0, 12) : [],
    colors: Array.isArray(data.colors) ? data.colors.map(String) : [],
    sizes: Array.isArray(data.sizes) ? data.sizes.map(String) : [],
    currency: (data.currency as ProductCurrency) || 'USD',
    regularPrice,
    salePrice,
    discountPercent,
    amazonProductUrl: String(data.amazonProductUrl || ''),
    affiliateUrl: String(data.affiliateUrl || ''),
    videoUrl: String(data.videoUrl || ''),
    priceVerifiedDate: String(data.priceVerifiedDate || ''),
    availability: (data.availability as ProductAvailability) || 'in_stock',
    primaryImage: String(data.primaryImage || ''),
    imageCount: Number(data.imageCount) || 0,
    published: Boolean(data.published),
    featured: Boolean(data.featured),
    newArrival: Boolean(data.newArrival),
    seoTitle: String(data.seoTitle || ''),
    metaDescription: String(data.metaDescription || ''),
    ownerUid: String(data.ownerUid || ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapDocToImage(id: string, data: Record<string, any>): ProductImageItem {
  return {
    id,
    productId: String(data.productId || ''),
    published: Boolean(data.published),
    order: Number(data.order) || 0,
    isPrimary: Boolean(data.isPrimary),
    sourceType: data.sourceType === 'url' ? 'url' : 'upload',
    url: String(data.url || ''),
    alt: String(data.alt || ''),
    ownerUid: String(data.ownerUid || ''),
  };
}

export function subscribePublishedProducts(
  onUpdate: (products: Product[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'products';
  const q = query(collection(db, path), where('published', '==', true));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToProduct(d.id, d.data()));
      items.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeAdminProducts(
  onUpdate: (products: Product[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const currentUser = auth.currentUser;
  if (!isVerifiedAdminUser(currentUser)) {
    return () => {};
  }

  const path = 'products';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToProduct(d.id, d.data()));
      items.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function fetchProductImages(
  productId: string,
  adminMode = false
): Promise<ProductImageItem[]> {
  const path = `products/${productId}/images`;
  try {
    const colRef = collection(db, 'products', productId, 'images');
    const q = adminMode ? query(colRef) : query(colRef, where('published', '==', true));
    const snap = await getDocs(q);
    const imgs = snap.docs.map((d) => mapDocToImage(d.id, d.data()));
    imgs.sort((a, b) => a.order - b.order);
    return imgs;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublishedProductBySlug(slug: string): Promise<Product | null> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('slug', '==', slug),
      where('published', '==', true),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return mapDocToProduct(d.id, d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${path}?slug=${slug}`);
  }
}

function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function saveProductWithImages(
  input: SaveProductInput,
  existingProductsCatalog: Product[]
): Promise<string> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user) || !user) {
    throw new Error('Unauthorized: Please sign in with the verified store administrator account.');
  }

  const name = input.name.trim().slice(0, 160);
  if (name.length < 2) {
    throw new Error('Product name must be at least 2 characters.');
  }

  const description = input.description.trim().slice(0, 8000);
  if (description.length < 10) {
    throw new Error('Product description must be at least 10 characters.');
  }

  const regularPrice = Number(input.regularPrice);
  if (!Number.isFinite(regularPrice) || regularPrice <= 0 || regularPrice > 10000000) {
    throw new Error('Regular price must be a positive number.');
  }

  let salePrice = regularPrice;
  if (input.salePrice !== null && input.salePrice !== undefined && String(input.salePrice).trim() !== '') {
    const parsedSale = Number(input.salePrice);
    if (!Number.isFinite(parsedSale) || parsedSale <= 0) {
      throw new Error('Sale price must be greater than zero when provided.');
    }
    if (parsedSale > regularPrice) {
      throw new Error('Sale price cannot exceed the regular price.');
    }
    salePrice = parsedSale;
  }

  const discountPercent = calculateDiscountPercent(regularPrice, salePrice);

  const trimmedAff = input.affiliateUrl.trim().slice(0, 1000);
  if (trimmedAff && !isValidAmazonAffiliateUrl(trimmedAff)) {
    throw new Error('Affiliate link must be a valid https:// URL (e.g. https://www.amazon.com/...).');
  }

  const trimmedAmazonUrl = (input.amazonProductUrl || '').trim().slice(0, 1000);
  if (trimmedAmazonUrl && !isValidAmazonAffiliateUrl(trimmedAmazonUrl)) {
    throw new Error('Amazon product URL must be a valid https:// link.');
  }

  const trimmedVideoUrl = (input.videoUrl || '').trim().slice(0, 1000);
  if (trimmedVideoUrl && !isValidVideoUrl(trimmedVideoUrl)) {
    throw new Error('Product video URL must be a valid https:// link.');
  }

  const storeCategorySlug = slugifyProductName(input.storeCategory || 'other').slice(0, 80) || 'other';
  const priceVerifiedDate = (input.priceVerifiedDate || '').trim().slice(0, 40);

  let slug = slugifyProductName(input.slug || name).slice(0, 160);
  const colliding = existingProductsCatalog.some(
    (p) => p.slug === slug && p.id !== input.existingProductId
  );
  if (colliding) {
    slug = `${slug.slice(0, 145)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const validImages = input.images
    .filter((img) => img.url && (img.url.startsWith('https://') || img.url.startsWith('data:image/')))
    .slice(0, 12);

  if (validImages.length === 0) {
    throw new Error('Please add at least one product image (5+ recommended).');
  }

  const primaryIdx = Math.max(0, validImages.findIndex((i) => i.isPrimary));
  const orderedImages = [
    validImages[primaryIdx],
    ...validImages.filter((_, idx) => idx !== primaryIdx),
  ];

  const primarySource = orderedImages[0]?.url || '';
  const primaryImage = await createThumbnailFromSource(primarySource);

  const isUpdate = Boolean(input.existingProductId);
  const productId = input.existingProductId || generateSafeId('prod');
  const productRef = doc(db, 'products', productId);

  const colors = input.colors.map((c) => c.trim().slice(0, 60)).filter(Boolean).slice(0, 20);
  const sizes = input.sizes.map((s) => s.trim().slice(0, 40)).filter(Boolean).slice(0, 20);
  const features = (input.features || []).map((f) => f.trim().slice(0, 160)).filter(Boolean).slice(0, 12);
  const validSeason: ProductSeason =
    input.season === 'Summer' || input.season === 'Winter' || input.season === 'All Season' ? input.season : '';

  const productPayload: Record<string, any> = {
    id: productId,
    slug,
    name,
    category: input.category,
    storeCategory: storeCategorySlug,
    collectionTag: input.collectionTag.trim().slice(0, 80),
    description,
    fabricNote: input.fabricNote.trim().slice(0, 600),
    subcategory: (input.subcategory || '').trim().slice(0, 80),
    productType: (input.productType || '').trim().slice(0, 80),
    season: validSeason,
    brand: (input.brand || '').trim().slice(0, 80),
    material: (input.material || '').trim().slice(0, 200),
    features,
    colors,
    sizes,
    currency: input.currency,
    regularPrice,
    salePrice,
    discountPercent,
    amazonProductUrl: trimmedAmazonUrl,
    affiliateUrl: trimmedAff,
    videoUrl: trimmedVideoUrl,
    priceVerifiedDate,
    availability: input.availability,
    primaryImage,
    imageCount: orderedImages.length,
    published: Boolean(input.published),
    featured: Boolean(input.featured),
    newArrival: Boolean(input.newArrival),
    seoTitle: input.seoTitle.trim().slice(0, 160),
    metaDescription: input.metaDescription.trim().slice(0, 320),
    ownerUid: isUpdate && input.existingOwnerUid ? input.existingOwnerUid : user.uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);

    if (isUpdate) {
      const existingImagesSnap = await getDocs(collection(db, 'products', productId, 'images'));
      const existingImagesMap = new Map<string, Record<string, any>>();
      existingImagesSnap.docs.forEach((d) => existingImagesMap.set(d.id, d.data()));

      // Retrieve parent createdAt so immutable check passes strictly via updateDoc fields ONLY!
      // Using batch.update on affected fields skips modifying createdAt or ownerUid completely.
      const { id: _id, ownerUid: _owner, ...updatableFields } = productPayload;
      batch.update(productRef, updatableFields);

      const retainedIds = new Set<string>();
      orderedImages.forEach((img, idx) => {
        const imgId = img.id && existingImagesMap.has(img.id) ? img.id : generateSafeId('img');
        retainedIds.add(imgId);
        const imgRef = doc(db, 'products', productId, 'images', imgId);
        const altText = (img.alt || `${name} view ${idx + 1}`).trim().slice(0, 200);

        if (existingImagesMap.has(imgId)) {
          batch.update(imgRef, {
            published: Boolean(input.published),
            order: idx,
            isPrimary: idx === 0,
            sourceType: img.sourceType,
            url: img.url.slice(0, 450000),
            alt: altText,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(imgRef, {
            id: imgId,
            productId,
            published: Boolean(input.published),
            order: idx,
            isPrimary: idx === 0,
            sourceType: img.sourceType,
            url: img.url.slice(0, 450000),
            alt: altText,
            ownerUid: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });

      existingImagesSnap.docs.forEach((d) => {
        if (!retainedIds.has(d.id)) {
          batch.delete(d.ref);
        }
      });
    } else {
      productPayload.createdAt = serverTimestamp();
      batch.set(productRef, productPayload);

      orderedImages.forEach((img, idx) => {
        const imgId = generateSafeId('img');
        const imgRef = doc(db, 'products', productId, 'images', imgId);
        const altText = (img.alt || `${name} view ${idx + 1}`).trim().slice(0, 200);
        batch.set(imgRef, {
          id: imgId,
          productId,
          published: Boolean(input.published),
          order: idx,
          isPrimary: idx === 0,
          sourceType: img.sourceType,
          url: img.url.slice(0, 450000),
          alt: altText,
          ownerUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    await batch.commit();
    return productId;
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, `products/${productId}`);
  }
}

export async function toggleProductPublish(product: Product, nextPublished: boolean): Promise<void> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user)) {
    throw new Error('Unauthorized: Admin sign-in required.');
  }

  const productRef = doc(db, 'products', product.id);
  try {
    const batch = writeBatch(db);
    batch.update(productRef, {
      published: nextPublished,
      featured: product.featured,
      newArrival: product.newArrival,
      updatedAt: serverTimestamp(),
    });

    const imgsSnap = await getDocs(collection(db, 'products', product.id, 'images'));
    imgsSnap.docs.forEach((d) => {
      batch.update(d.ref, {
        published: nextPublished,
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${product.id}`);
  }
}

export async function deleteProductWithImages(productId: string): Promise<void> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user)) {
    throw new Error('Unauthorized: Admin sign-in required.');
  }

  try {
    const imgsSnap = await getDocs(collection(db, 'products', productId, 'images'));
    const batch = writeBatch(db);
    imgsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'products', productId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

// ==========================================
// STORE CATEGORIES (/categories/{categoryId})
// ==========================================

export function subscribeCategories(
  onUpdate: (categories: StoreCategoryItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'categories';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: StoreCategoryItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          slug: String(data.slug || d.id),
          name: String(data.name || ''),
          description: String(data.description || ''),
          ownerUid: String(data.ownerUid || ''),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      });
      items.sort((a, b) => a.name.localeCompare(b.name));
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function saveStoreCategory(input: {
  name: string;
  slug?: string;
  description?: string;
  isUpdate?: boolean;
}): Promise<string> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user) || !user) {
    throw new Error('Unauthorized: Admin sign-in required.');
  }

  const name = input.name.trim().slice(0, 80);
  if (name.length < 2) {
    throw new Error('Category name must be at least 2 characters.');
  }

  const slug = slugifyProductName(input.slug || name).slice(0, 80);
  if (slug.length < 1) {
    throw new Error('Please enter a valid category slug.');
  }

  const description = (input.description || '').trim().slice(0, 400);
  const ref = doc(db, 'categories', slug);

  try {
    if (input.isUpdate) {
      await updateDoc(ref, {
        name,
        description,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: slug,
        slug,
        name,
        description,
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return slug;
  } catch (error) {
    handleFirestoreError(error, input.isUpdate ? OperationType.UPDATE : OperationType.CREATE, `categories/${slug}`);
  }
}

export async function deleteStoreCategory(categoryId: string): Promise<void> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user)) {
    throw new Error('Unauthorized: Admin sign-in required.');
  }

  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}
