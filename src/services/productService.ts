import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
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
} from '../types';
import {
  calculateDiscountPercent,
  createThumbnailFromSource,
  isValidAmazonAffiliateUrl,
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
  collectionTag: string;
  description: string;
  fabricNote: string;
  colors: string[];
  sizes: string[];
  currency: ProductCurrency;
  regularPrice: number;
  salePrice?: number | null;
  affiliateUrl: string;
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
    collectionTag: String(data.collectionTag || ''),
    description: String(data.description || ''),
    fabricNote: String(data.fabricNote || ''),
    colors: Array.isArray(data.colors) ? data.colors.map(String) : [],
    sizes: Array.isArray(data.sizes) ? data.sizes.map(String) : [],
    currency: (data.currency as ProductCurrency) || 'USD',
    regularPrice,
    salePrice,
    discountPercent,
    affiliateUrl: String(data.affiliateUrl || ''),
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

  const productPayload: Record<string, any> = {
    id: productId,
    slug,
    name,
    category: input.category,
    collectionTag: input.collectionTag.trim().slice(0, 80),
    description,
    fabricNote: input.fabricNote.trim().slice(0, 600),
    colors,
    sizes,
    currency: input.currency,
    regularPrice,
    salePrice,
    discountPercent,
    affiliateUrl: trimmedAff,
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
