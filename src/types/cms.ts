export type CmsPageType = 'custom' | 'landing' | 'policy' | 'info';

export type NavLocation = 'header' | 'footer_shop' | 'footer_guides' | 'footer_info';

export type MediaFolder = 'articles' | 'products' | 'banners' | 'branding' | 'general';

export interface CmsArticle {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  featuredImage: string;
  imageAlt: string;
  imageCaption: string;
  contentHtml: string;
  category: string;
  tags: string[];
  authorName: string;
  authorRole: string;
  authorAvatar: string;
  readTime: string;
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  published: boolean;
  featured: boolean;
  publishDate: string;
  updatedDate: string;
  ownerUid: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  heroImage: string;
  contentHtml: string;
  pageType: CmsPageType;
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  published: boolean;
  showInFooter: boolean;
  ownerUid: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface GeneralSiteSettings {
  id: 'general';
  brandName: string;
  brandHighlight: string;
  subtitle: string;
  announcementText: string;
  announcementHighlight: string;
  logoUrl: string;
  defaultSeoTitle: string;
  defaultMetaDescription: string;
  defaultCanonicalBase: string;
  contactWhatsApp: string;
  contactWhatsAppUrl: string;
  contactHeading: string;
  contactDescription: string;
  contactHours: string;
  footerSummary: string;
  footerDisclaimer: string;
  copyrightText: string;
  ownerUid?: string;
  updatedAtMs?: number;
}

export interface HomepageSettings {
  id: 'homepage';
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCtaText: string;
  heroSecondaryCtaText: string;
  heroImageUrl: string;
  categoriesEyebrow: string;
  categoriesTitle: string;
  categoriesSubtitle: string;
  featuredEyebrow: string;
  featuredTitle: string;
  collectionsEyebrow: string;
  collectionsTitle: string;
  collectionsSubtitle: string;
  summerImageUrl: string;
  summerTitle: string;
  summerSubtitle: string;
  winterImageUrl: string;
  winterTitle: string;
  winterSubtitle: string;
  fabricsImageUrl: string;
  fabricsTitle: string;
  fabricsSubtitle: string;
  guidesEyebrow: string;
  guidesTitle: string;
  guidesDescription: string;
  guidesImageUrl: string;
  affiliateStripText: string;
  showLatestArrivals: boolean;
  showPopularOutfits: boolean;
  showGuidesHub: boolean;
  showAffiliateStrip: boolean;
  ownerUid?: string;
  updatedAtMs?: number;
}

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
  view: string;
  slug: string;
  location: NavLocation;
  order: number;
  visible: boolean;
  openInNewTab: boolean;
  ownerUid?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface MediaAsset {
  id: string;
  name: string;
  alt: string;
  folder: MediaFolder;
  url: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  sourceType: 'inline' | 'storage' | 'url';
  ownerUid: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}
