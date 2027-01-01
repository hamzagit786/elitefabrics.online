import {
  collection,
  deleteDoc,
  doc,
  DocumentSnapshot,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, isVerifiedAdminUser, OperationType } from '../firebase';
import {
  CmsArticle,
  CmsPage,
  CmsPageType,
  GeneralSiteSettings,
  HomepageSettings,
  MediaAsset,
  MediaFolder,
  NavigationItem,
  NavLocation,
} from '../types/cms';
import {
  DEFAULT_GENERAL_SETTINGS,
  DEFAULT_HOMEPAGE_SETTINGS,
  DEFAULT_NAVIGATION_ITEMS,
} from '../data/cmsDefaults';
import { slugifyProductName } from '../utils/storeHelpers';
import {
  CompressedImageResult,
  compressImageForFirestore,
  COMPRESSION_PRESETS,
  estimateUtf8Bytes,
  formatByteSize,
  MAX_CONTENT_HTML_CHARS,
  MAX_FIRESTORE_DOC_ESTIMATE_BYTES,
  validateImageFieldForFirestore,
} from '../utils/imageCompression';
import { deleteLegacyStorageObject } from './storageService';

function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts) {
    return Number((ts as { seconds: number }).seconds) * 1000;
  }
  return 0;
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function requireAdmin() {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user) || !user) {
    throw new Error('Unauthorized: Please sign in with the verified admin account.');
  }
  return user;
}

// ==========================================
// 1. ARTICLES (/articles/{articleId})
// ==========================================

function mapDocToArticle(id: string, data: Record<string, any>): CmsArticle {
  return {
    id,
    slug: String(data.slug || ''),
    title: String(data.title || ''),
    subtitle: String(data.subtitle || ''),
    excerpt: String(data.excerpt || ''),
    featuredImage: String(data.featuredImage || ''),
    imageAlt: String(data.imageAlt || ''),
    imageCaption: String(data.imageCaption || ''),
    contentHtml: String(data.contentHtml || ''),
    category: String(data.category || 'Fabric Guides'),
    tags: Array.isArray(data.tags) ? data.tags.map(String).filter(Boolean).slice(0, 20) : [],
    authorName: String(data.authorName || 'Elite Fabrics Editorial Team'),
    authorRole: String(data.authorRole || 'Textile Editorial Desk'),
    authorAvatar: String(data.authorAvatar || '/images/elite-fabrics-logo.png'),
    readTime: String(data.readTime || '5 min read'),
    seoTitle: String(data.seoTitle || ''),
    metaDescription: String(data.metaDescription || ''),
    canonicalUrl: String(data.canonicalUrl || ''),
    published: Boolean(data.published),
    featured: Boolean(data.featured),
    publishDate: String(data.publishDate || ''),
    updatedDate: String(data.updatedDate || ''),
    ownerUid: String(data.ownerUid || ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export function subscribePublishedCmsArticles(
  onUpdate: (articles: CmsArticle[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'articles';
  const q = query(collection(db, path), where('published', '==', true), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToArticle(d.id, d.data()));
      items.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeAdminCmsArticles(
  onUpdate: (articles: CmsArticle[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!isVerifiedAdminUser(auth.currentUser)) return () => {};
  const path = 'articles';
  const q = query(collection(db, path), limit(250));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToArticle(d.id, d.data()));
      items.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export interface SaveArticleInput {
  id?: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt?: string;
  featuredImage?: string;
  imageAlt?: string;
  imageCaption?: string;
  contentHtml: string;
  category: string;
  tags: string[];
  authorName?: string;
  authorRole?: string;
  authorAvatar?: string;
  readTime?: string;
  seoTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  published: boolean;
  featured: boolean;
  publishDate?: string;
  updatedDate?: string;
}

export async function saveCmsArticle(input: SaveArticleInput): Promise<string> {
  const user = requireAdmin();
  const title = input.title.trim().slice(0, 200);
  if (title.length < 2) throw new Error('Article title must be at least 2 characters.');

  const slug = slugifyProductName(input.slug || title).slice(0, 160);
  if (slug.length < 2) throw new Error('Please provide a valid URL slug.');

  const today = new Date().toISOString().slice(0, 10);
  const articleId = input.id || generateId('art');
  const isUpdate = Boolean(input.id);

  const featuredImage = (input.featuredImage || '').trim();
  const authorAvatar = (input.authorAvatar || '/images/elite-fabrics-logo.png').trim();
  const contentHtml = input.contentHtml || '';

  validateImageFieldForFirestore(featuredImage, COMPRESSION_PRESETS.articles.maxChars, 'Article featured image');
  validateImageFieldForFirestore(authorAvatar, COMPRESSION_PRESETS.branding.maxChars, 'Author avatar');

  if (contentHtml.length > MAX_CONTENT_HTML_CHARS) {
    throw new Error(
      `Article content is too large (${formatByteSize(contentHtml.length)}; max ${formatByteSize(MAX_CONTENT_HTML_CHARS)}). Use external HTTPS image URLs for multi-image articles.`
    );
  }

  const payload = {
    id: articleId,
    slug,
    title,
    subtitle: (input.subtitle || '').trim().slice(0, 300),
    excerpt: (input.excerpt || '').trim().slice(0, 1000),
    featuredImage,
    imageAlt: (input.imageAlt || title).trim().slice(0, 220),
    imageCaption: (input.imageCaption || '').trim().slice(0, 400),
    contentHtml,
    category: (input.category || 'Fabric Guides').trim().slice(0, 80),
    tags: input.tags.map((t) => t.trim().slice(0, 60)).filter(Boolean).slice(0, 20),
    authorName: (input.authorName || 'Elite Fabrics Editorial Team').trim().slice(0, 100),
    authorRole: (input.authorRole || 'Textile Editorial Desk').trim().slice(0, 120),
    authorAvatar,
    readTime: (input.readTime || '5 min read').trim().slice(0, 40),
    seoTitle: (input.seoTitle || '').trim().slice(0, 160),
    metaDescription: (input.metaDescription || '').trim().slice(0, 320),
    canonicalUrl: (input.canonicalUrl || `https://elitefabrics.online/articles/${slug}`).trim().slice(0, 500),
    published: Boolean(input.published),
    featured: Boolean(input.featured),
    publishDate: (input.publishDate || today).trim().slice(0, 40),
    updatedDate: (input.updatedDate || today).trim().slice(0, 40),
    updatedAt: serverTimestamp(),
  };

  const docEstimate = estimateUtf8Bytes(payload);
  if (docEstimate > MAX_FIRESTORE_DOC_ESTIMATE_BYTES) {
    throw new Error(
      `This article exceeds the safe Firestore document size (${formatByteSize(docEstimate)} / ${formatByteSize(MAX_FIRESTORE_DOC_ESTIMATE_BYTES)} limit). Use external HTTPS URLs for large or multiple images.`
    );
  }

  try {
    const ref = doc(db, 'articles', articleId);
    if (isUpdate) {
      const { id: _id, ...updatable } = payload;
      await updateDoc(ref, updatable);
    } else {
      await setDoc(ref, {
        ...payload,
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
      });
    }
    return articleId;
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, `articles/${articleId}`);
  }
}

export async function toggleCmsArticlePublish(article: CmsArticle, nextPublished: boolean): Promise<void> {
  requireAdmin();
  try {
    await updateDoc(doc(db, 'articles', article.id), {
      published: nextPublished,
      featured: article.featured,
      updatedDate: new Date().toISOString().slice(0, 10),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `articles/${article.id}`);
  }
}

export async function deleteCmsArticle(articleId: string): Promise<void> {
  requireAdmin();
  try {
    await deleteDoc(doc(db, 'articles', articleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `articles/${articleId}`);
  }
}

// ==========================================
// 2. PAGES (/pages/{pageId})
// ==========================================

function mapDocToPage(id: string, data: Record<string, any>): CmsPage {
  return {
    id,
    slug: String(data.slug || id),
    title: String(data.title || ''),
    subtitle: String(data.subtitle || ''),
    heroImage: String(data.heroImage || ''),
    contentHtml: String(data.contentHtml || ''),
    pageType: (['custom', 'landing', 'policy', 'info'].includes(String(data.pageType)) ? data.pageType : 'custom') as CmsPageType,
    seoTitle: String(data.seoTitle || ''),
    metaDescription: String(data.metaDescription || ''),
    canonicalUrl: String(data.canonicalUrl || ''),
    published: Boolean(data.published),
    showInFooter: Boolean(data.showInFooter),
    ownerUid: String(data.ownerUid || ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export function subscribePublishedCmsPages(
  onUpdate: (pages: CmsPage[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'pages';
  const q = query(collection(db, path), where('published', '==', true), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToPage(d.id, d.data()));
      items.sort((a, b) => a.title.localeCompare(b.title));
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeAdminCmsPages(
  onUpdate: (pages: CmsPage[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!isVerifiedAdminUser(auth.currentUser)) return () => {};
  const path = 'pages';
  const q = query(collection(db, path), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToPage(d.id, d.data()));
      items.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function saveCmsPage(input: {
  slug: string;
  title: string;
  subtitle?: string;
  heroImage?: string;
  contentHtml: string;
  pageType: CmsPageType;
  seoTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  published: boolean;
  showInFooter: boolean;
  isUpdate?: boolean;
}): Promise<string> {
  const user = requireAdmin();
  const title = input.title.trim().slice(0, 180);
  if (title.length < 2) throw new Error('Page title must be at least 2 characters.');

  const slug = slugifyProductName(input.slug || title).slice(0, 120);
  if (slug.length < 2) throw new Error('Page slug must be at least 2 characters.');

  const heroImage = (input.heroImage || '').trim();
  const contentHtml = input.contentHtml || '';

  validateImageFieldForFirestore(heroImage, COMPRESSION_PRESETS.pages.maxChars, 'Page hero image');
  if (contentHtml.length > MAX_CONTENT_HTML_CHARS) {
    throw new Error(
      `Page content is too large (${formatByteSize(contentHtml.length)}; max ${formatByteSize(MAX_CONTENT_HTML_CHARS)}). Use external HTTPS image URLs for multi-image pages.`
    );
  }

  const payload = {
    title,
    subtitle: (input.subtitle || '').trim().slice(0, 400),
    heroImage,
    contentHtml,
    pageType: input.pageType,
    seoTitle: (input.seoTitle || '').trim().slice(0, 160),
    metaDescription: (input.metaDescription || '').trim().slice(0, 320),
    canonicalUrl: (input.canonicalUrl || `https://elitefabrics.online/p/${slug}`).trim().slice(0, 500),
    published: Boolean(input.published),
    showInFooter: Boolean(input.showInFooter),
    updatedAt: serverTimestamp(),
  };

  const docEstimate = estimateUtf8Bytes(payload);
  if (docEstimate > MAX_FIRESTORE_DOC_ESTIMATE_BYTES) {
    throw new Error(
      `This page exceeds the safe Firestore document size (${formatByteSize(docEstimate)} / ${formatByteSize(MAX_FIRESTORE_DOC_ESTIMATE_BYTES)} limit). Use external HTTPS URLs for large or multiple images.`
    );
  }

  try {
    const ref = doc(db, 'pages', slug);
    if (input.isUpdate) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        id: slug,
        slug,
        ...payload,
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
      });
    }
    return slug;
  } catch (error) {
    handleFirestoreError(error, input.isUpdate ? OperationType.UPDATE : OperationType.CREATE, `pages/${slug}`);
  }
}

export async function toggleCmsPagePublish(page: CmsPage, nextPublished: boolean): Promise<void> {
  requireAdmin();
  try {
    await updateDoc(doc(db, 'pages', page.id), {
      published: nextPublished,
      showInFooter: page.showInFooter,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pages/${page.id}`);
  }
}

export async function deleteCmsPage(pageId: string): Promise<void> {
  requireAdmin();
  try {
    await deleteDoc(doc(db, 'pages', pageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `pages/${pageId}`);
  }
}

// ==========================================
// 3. WEBSITE SETTINGS (/websiteSettings/{general|homepage})
// ==========================================

export function subscribeWebsiteSettings(
  onUpdate: (general: GeneralSiteSettings, homepage: HomepageSettings) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'websiteSettings';
  const q = query(collection(db, path), limit(20));
  return onSnapshot(
    q,
    (snapshot) => {
      let general: GeneralSiteSettings = { ...DEFAULT_GENERAL_SETTINGS };
      let homepage: HomepageSettings = { ...DEFAULT_HOMEPAGE_SETTINGS };
      snapshot.docs.forEach((d) => {
        const data = d.data();
        if (d.id === 'general') {
          general = {
            ...DEFAULT_GENERAL_SETTINGS,
            ...data,
            id: 'general',
            updatedAtMs: toMillis(data.updatedAt),
          };
        } else if (d.id === 'homepage') {
          homepage = {
            ...DEFAULT_HOMEPAGE_SETTINGS,
            ...data,
            id: 'homepage',
            updatedAtMs: toMillis(data.updatedAt),
          };
        }
      });
      onUpdate(general, homepage);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function saveGeneralSettings(settings: Omit<GeneralSiteSettings, 'id' | 'ownerUid' | 'updatedAtMs'>): Promise<void> {
  const user = requireAdmin();
  const logoUrl = settings.logoUrl.trim();
  validateImageFieldForFirestore(logoUrl, COMPRESSION_PRESETS.branding.maxChars, 'Brand logo');
  try {
    await setDoc(doc(db, 'websiteSettings', 'general'), {
      id: 'general',
      brandName: settings.brandName.trim().slice(0, 80) || 'ELITE',
      brandHighlight: settings.brandHighlight.trim().slice(0, 80),
      subtitle: settings.subtitle.trim().slice(0, 120),
      announcementText: settings.announcementText.trim().slice(0, 180),
      announcementHighlight: settings.announcementHighlight.trim().slice(0, 100),
      logoUrl,
      defaultSeoTitle: settings.defaultSeoTitle.trim().slice(0, 160),
      defaultMetaDescription: settings.defaultMetaDescription.trim().slice(0, 320),
      defaultCanonicalBase: settings.defaultCanonicalBase.trim().slice(0, 2000),
      contactWhatsApp: settings.contactWhatsApp.trim().slice(0, 40),
      contactWhatsAppUrl: settings.contactWhatsAppUrl.trim().slice(0, 2000),
      contactHeading: settings.contactHeading.trim().slice(0, 160),
      contactDescription: settings.contactDescription.trim().slice(0, 600),
      contactHours: settings.contactHours.trim().slice(0, 300),
      footerSummary: settings.footerSummary.trim().slice(0, 600),
      footerDisclaimer: settings.footerDisclaimer.trim().slice(0, 400),
      copyrightText: settings.copyrightText.trim().slice(0, 160),
      ownerUid: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'websiteSettings/general');
  }
}

export async function saveHomepageSettings(settings: Omit<HomepageSettings, 'id' | 'ownerUid' | 'updatedAtMs'>): Promise<void> {
  const user = requireAdmin();
  const bannerCap = COMPRESSION_PRESETS.banners.maxChars;
  const heroImageUrl = settings.heroImageUrl.trim();
  const summerImageUrl = settings.summerImageUrl.trim();
  const winterImageUrl = settings.winterImageUrl.trim();
  const fabricsImageUrl = settings.fabricsImageUrl.trim();
  const guidesImageUrl = settings.guidesImageUrl.trim();

  validateImageFieldForFirestore(heroImageUrl, bannerCap, 'Main hero banner');
  validateImageFieldForFirestore(summerImageUrl, bannerCap, 'Summer collection image');
  validateImageFieldForFirestore(winterImageUrl, bannerCap, 'Winter collection image');
  validateImageFieldForFirestore(fabricsImageUrl, bannerCap, 'Fabrics collection image');
  validateImageFieldForFirestore(guidesImageUrl, bannerCap, 'Fabric Guides image');

  const payload = {
    id: 'homepage',
    heroEyebrow: settings.heroEyebrow.trim().slice(0, 80),
    heroTitle: settings.heroTitle.trim().slice(0, 160) || 'Fashion, Fabrics & Outfits',
    heroSubtitle: settings.heroSubtitle.trim().slice(0, 400),
    heroPrimaryCtaText: settings.heroPrimaryCtaText.trim().slice(0, 60),
    heroSecondaryCtaText: settings.heroSecondaryCtaText.trim().slice(0, 60),
    heroImageUrl,
    categoriesEyebrow: settings.categoriesEyebrow.trim().slice(0, 80),
    categoriesTitle: settings.categoriesTitle.trim().slice(0, 120),
    categoriesSubtitle: settings.categoriesSubtitle.trim().slice(0, 160),
    featuredEyebrow: settings.featuredEyebrow.trim().slice(0, 80),
    featuredTitle: settings.featuredTitle.trim().slice(0, 120),
    collectionsEyebrow: settings.collectionsEyebrow.trim().slice(0, 80),
    collectionsTitle: settings.collectionsTitle.trim().slice(0, 120),
    collectionsSubtitle: settings.collectionsSubtitle.trim().slice(0, 160),
    summerImageUrl,
    summerTitle: settings.summerTitle.trim().slice(0, 80),
    summerSubtitle: settings.summerSubtitle.trim().slice(0, 80),
    winterImageUrl,
    winterTitle: settings.winterTitle.trim().slice(0, 80),
    winterSubtitle: settings.winterSubtitle.trim().slice(0, 80),
    fabricsImageUrl,
    fabricsTitle: settings.fabricsTitle.trim().slice(0, 80),
    fabricsSubtitle: settings.fabricsSubtitle.trim().slice(0, 80),
    guidesEyebrow: settings.guidesEyebrow.trim().slice(0, 80),
    guidesTitle: settings.guidesTitle.trim().slice(0, 120),
    guidesDescription: settings.guidesDescription.trim().slice(0, 600),
    guidesImageUrl,
    affiliateStripText: settings.affiliateStripText.trim().slice(0, 500),
    showLatestArrivals: Boolean(settings.showLatestArrivals),
    showPopularOutfits: Boolean(settings.showPopularOutfits),
    showGuidesHub: Boolean(settings.showGuidesHub),
    showAffiliateStrip: Boolean(settings.showAffiliateStrip),
    ownerUid: user.uid,
    updatedAt: serverTimestamp(),
  };

  const docEstimate = estimateUtf8Bytes(payload);
  if (docEstimate > MAX_FIRESTORE_DOC_ESTIMATE_BYTES) {
    throw new Error(
      `Combined homepage banners exceed the safe Firestore document size (${formatByteSize(docEstimate)} / ${formatByteSize(MAX_FIRESTORE_DOC_ESTIMATE_BYTES)} limit). Use smaller compressed images or external HTTPS URLs.`
    );
  }

  try {
    await setDoc(doc(db, 'websiteSettings', 'homepage'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'websiteSettings/homepage');
  }
}

// ==========================================
// 4. NAVIGATION (/navigation/{itemId})
// ==========================================

function mapDocToNav(id: string, data: Record<string, any>): NavigationItem {
  return {
    id,
    label: String(data.label || ''),
    href: String(data.href || '/'),
    view: String(data.view || ''),
    slug: String(data.slug || ''),
    location: (['header', 'footer_shop', 'footer_guides', 'footer_info'].includes(String(data.location))
      ? data.location
      : 'header') as NavLocation,
    order: Number(data.order) || 0,
    visible: Boolean(data.visible),
    openInNewTab: Boolean(data.openInNewTab),
    ownerUid: String(data.ownerUid || ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export function subscribePublicNavigation(
  onUpdate: (items: NavigationItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'navigation';
  const q = query(collection(db, path), where('visible', '==', true), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToNav(d.id, d.data()));
      items.sort((a, b) => a.order - b.order);
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeAdminNavigation(
  onUpdate: (items: NavigationItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!isVerifiedAdminUser(auth.currentUser)) return () => {};
  const path = 'navigation';
  const q = query(collection(db, path), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToNav(d.id, d.data()));
      items.sort((a, b) => a.order - b.order);
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function saveNavigationItem(input: {
  id?: string;
  label: string;
  href: string;
  view?: string;
  slug?: string;
  location: NavLocation;
  order: number;
  visible: boolean;
  openInNewTab: boolean;
}): Promise<string> {
  const user = requireAdmin();
  const label = input.label.trim().slice(0, 60);
  const href = input.href.trim().slice(0, 500);
  if (!label) throw new Error('Menu label is required.');
  if (!href) throw new Error('Link URL/path is required.');

  const itemId = input.id || generateId('nav');
  const isUpdate = Boolean(input.id);

  const payload = {
    label,
    href,
    view: (input.view || '').trim().slice(0, 60),
    slug: (input.slug || '').trim().slice(0, 120),
    location: input.location,
    order: Math.max(0, Math.min(500, Math.round(input.order))),
    visible: Boolean(input.visible),
    openInNewTab: Boolean(input.openInNewTab),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'navigation', itemId);
    if (isUpdate) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        id: itemId,
        ...payload,
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
      });
    }
    return itemId;
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, `navigation/${itemId}`);
  }
}

export async function reorderNavigationPair(itemA: NavigationItem, itemB: NavigationItem): Promise<void> {
  requireAdmin();
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'navigation', itemA.id), {
      label: itemA.label,
      href: itemA.href,
      view: itemA.view,
      slug: itemA.slug,
      location: itemA.location,
      order: itemB.order,
      visible: itemA.visible,
      openInNewTab: itemA.openInNewTab,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'navigation', itemB.id), {
      label: itemB.label,
      href: itemB.href,
      view: itemB.view,
      slug: itemB.slug,
      location: itemB.location,
      order: itemA.order,
      visible: itemB.visible,
      openInNewTab: itemB.openInNewTab,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'navigation');
  }
}

export async function deleteNavigationItem(itemId: string): Promise<void> {
  requireAdmin();
  try {
    await deleteDoc(doc(db, 'navigation', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `navigation/${itemId}`);
  }
}

export async function importDefaultNavigationToFirestore(): Promise<number> {
  const user = requireAdmin();
  try {
    const batch = writeBatch(db);
    for (const item of DEFAULT_NAVIGATION_ITEMS) {
      batch.set(doc(db, 'navigation', item.id), {
        ...item,
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return DEFAULT_NAVIGATION_ITEMS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'navigation');
  }
}

// ==========================================
// 5. MEDIA LIBRARY (/media/{mediaId})
// ==========================================

export const MEDIA_PAGE_SIZE = 24;

function mapDocToMedia(id: string, data: Record<string, any>): MediaAsset {
  const rawSource = String(data.sourceType || 'url');
  const sourceType: 'inline' | 'storage' | 'url' =
    rawSource === 'inline' ? 'inline' : rawSource === 'storage' ? 'storage' : 'url';
  return {
    id,
    name: String(data.name || ''),
    alt: String(data.alt || ''),
    folder: (['articles', 'products', 'banners', 'branding', 'general'].includes(String(data.folder))
      ? data.folder
      : 'general') as MediaFolder,
    url: String(data.url || ''),
    storagePath: String(data.storagePath || ''),
    mimeType: String(data.mimeType || ''),
    sizeBytes: Number(data.sizeBytes) || 0,
    sourceType,
    ownerUid: String(data.ownerUid || ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export interface MediaPageResult {
  items: MediaAsset[];
  lastDoc: DocumentSnapshot | null;
  hasMore: boolean;
}

/**
 * Cursor-paginated one-time fetch for the Media Library to keep Firestore read units low
 * when storing compressed inline images.
 */
export async function fetchMediaLibraryPage(options?: {
  pageSize?: number;
  cursor?: DocumentSnapshot | null;
}): Promise<MediaPageResult> {
  const pageSize = Math.max(1, Math.min(50, options?.pageSize ?? MEDIA_PAGE_SIZE));
  const path = 'media';
  try {
    const constraints = options?.cursor
      ? [orderBy('createdAt', 'desc'), startAfter(options.cursor), limit(pageSize)]
      : [orderBy('createdAt', 'desc'), limit(pageSize)];
    const snapshot = await getDocs(query(collection(db, path), ...constraints));
    const items = snapshot.docs.map((d) => mapDocToMedia(d.id, d.data()));
    const lastDoc = snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
    return {
      items,
      lastDoc,
      hasMore: snapshot.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeMediaLibrary(
  onUpdate: (items: MediaAsset[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'media';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(MEDIA_PAGE_SIZE));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToMedia(d.id, d.data()));
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export interface UploadedMediaResponse {
  asset: MediaAsset;
  compression: CompressedImageResult;
}

/**
 * Auto-resizes and compresses an image in the browser, then stores it directly inside
 * its own Firestore `/media/{mediaId}` document (no Firebase Storage or Blaze upgrade needed).
 */
export async function uploadAndRegisterMedia(
  file: File,
  folder: MediaFolder,
  alt?: string,
  onProgress?: (percent: number) => void
): Promise<UploadedMediaResponse> {
  const user = requireAdmin();
  if (onProgress) onProgress(15);
  const compression = await compressImageForFirestore(file, folder);
  if (onProgress) onProgress(70);

  const mediaId = generateId('med');
  const docData = {
    id: mediaId,
    name: file.name.trim().slice(0, 160) || 'Compressed Image',
    alt: (alt || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')).trim().slice(0, 220),
    folder,
    url: compression.dataUri,
    storagePath: '',
    mimeType: compression.mimeType.slice(0, 80),
    sizeBytes: Math.round(compression.estimatedBinaryBytes),
    sourceType: 'inline' as const,
    ownerUid: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'media', mediaId), docData);
    if (onProgress) onProgress(100);
    return {
      asset: {
        ...docData,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      },
      compression,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `media/${mediaId}`);
  }
}

export async function registerExternalMediaUrl(input: {
  name: string;
  url: string;
  alt?: string;
  folder: MediaFolder;
}): Promise<MediaAsset> {
  const user = requireAdmin();
  const url = input.url.trim().slice(0, 2000);
  if (!(url.startsWith('https://') || (url.startsWith('/') && !url.startsWith('//')))) {
    throw new Error('Media URL must start with https:// or /');
  }
  const name = input.name.trim().slice(0, 160) || 'External Image';
  const mediaId = generateId('med');

  const docData = {
    id: mediaId,
    name,
    alt: (input.alt || name).trim().slice(0, 220),
    folder: input.folder,
    url,
    storagePath: '',
    mimeType: 'image/external',
    sizeBytes: 0,
    sourceType: 'url' as const,
    ownerUid: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'media', mediaId), docData);
    return {
      ...docData,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `media/${mediaId}`);
  }
}

export async function updateMediaMetadata(
  media: MediaAsset,
  updates: { name: string; alt: string; folder: MediaFolder }
): Promise<void> {
  requireAdmin();
  try {
    await updateDoc(doc(db, 'media', media.id), {
      name: updates.name.trim().slice(0, 160) || media.name,
      alt: updates.alt.trim().slice(0, 220),
      folder: updates.folder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `media/${media.id}`);
  }
}

export async function deleteMediaAsset(media: MediaAsset): Promise<void> {
  requireAdmin();
  if (media.sourceType === 'storage' && media.storagePath) {
    await deleteLegacyStorageObject(media.storagePath);
  }
  try {
    await deleteDoc(doc(db, 'media', media.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `media/${media.id}`);
  }
}
