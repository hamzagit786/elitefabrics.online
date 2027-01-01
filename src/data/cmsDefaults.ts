import { Article, ContentCategory } from '../types';
import {
  CmsArticle,
  GeneralSiteSettings,
  HomepageSettings,
  NavigationItem,
} from '../types/cms';
import { extractTocAndAddIds } from '../utils/htmlSanitizer';

export const ARTICLE_CATEGORY_OPTIONS: ContentCategory[] = [
  'Fashion Fabrics',
  'Fabric Guides',
  'Fabric Types',
  'Fabric Comparisons',
  'Beginner Guides',
  'How-To Guides',
  'Fabric Care',
  'Trending Fabrics',
  'Pakistani Fabrics',
  'World Fabrics',
  'Sustainable Fabrics',
  'Textile History',
  'Textile Science',
  'Textile Industry',
  'Home Textile Fabrics',
  'Fabric Glossary',
  'Textile News & Trends',
  'Top Fabric Websites',
];

export const DEFAULT_GENERAL_SETTINGS: GeneralSiteSettings = {
  id: 'general',
  brandName: 'ELITE',
  brandHighlight: 'FABRICS',
  subtitle: 'Fashion, Fabrics & Outfits',
  announcementText: 'Curated Everyday Apparel Grounded in Textile Craft',
  announcementHighlight: 'Direct Links to Amazon',
  logoUrl: '/images/elite-fabrics-logo.png',
  defaultSeoTitle: 'Elite Fabrics | Fashion, Fabrics & Outfits',
  defaultMetaDescription:
    "Explore curated men's, women's, and children's fashion and outfits at Elite Fabrics, paired with our complete textile encyclopedia, fabric comparisons, and GSM calculators.",
  defaultCanonicalBase: 'https://elitefabrics.online',
  contactWhatsApp: '03257833708',
  contactWhatsAppUrl: 'https://wa.me/923257833708',
  contactHeading: 'Contact for your brand promotion',
  contactDescription:
    'For brand collaborations, product promotions, fashion partnerships and promotional inquiries, contact us directly on WhatsApp.',
  contactHours:
    'Available Monday – Saturday. Messages regarding brand promotions and article corrections are typically answered within 24 hours.',
  footerSummary:
    "Curated apparel picks across Women's, Men's, Children's, and Fabrics departments alongside our independent textile encyclopedia, comparison guides, and free fabric calculators.",
  footerDisclaimer: 'As an Amazon Associate, Elite Fabrics earns from qualifying purchases.',
  copyrightText: `© ${new Date().getFullYear()} Elite Fabrics. All rights reserved.`,
};

export const DEFAULT_HOMEPAGE_SETTINGS: HomepageSettings = {
  id: 'homepage',
  heroEyebrow: 'ELITE FABRICS',
  heroTitle: 'Fashion, Fabrics & Outfits',
  heroSubtitle: 'Curated Everyday Apparel Grounded in Textile Craft.',
  heroPrimaryCtaText: 'Shop Now',
  heroSecondaryCtaText: 'Fabric Guides',
  heroImageUrl: '',
  categoriesEyebrow: 'Departments',
  categoriesTitle: 'Shop by Category',
  categoriesSubtitle: "Women's, Men's & Children's Fashion",
  featuredEyebrow: 'Curated Selection',
  featuredTitle: 'Featured Products',
  collectionsEyebrow: 'Seasonal Edits',
  collectionsTitle: 'Fashion Collections',
  collectionsSubtitle: 'Curated by weave weight, fabric feel & season',
  summerImageUrl: '',
  summerTitle: 'Summer Outfits',
  summerSubtitle: 'Lightweight Weaves',
  winterImageUrl: '',
  winterTitle: 'Winter Outfits',
  winterSubtitle: 'Warm Layers',
  fabricsImageUrl: '',
  fabricsTitle: 'Fabrics Collection',
  fabricsSubtitle: 'Yardage & Suiting',
  guidesEyebrow: 'Textile Knowledge Base',
  guidesTitle: 'Fabric Guides & Care Library',
  guidesDescription:
    'Our full independent textile archive remains free to explore—38+ fabric profiles, 77+ articles, comparisons, Pakistani heritage weaves, glossary definitions, and 12 calculators.',
  guidesImageUrl: '',
  affiliateStripText:
    'As an Amazon Associate, Elite Fabrics earns from qualifying purchases. Prices and availability should always be confirmed on Amazon before ordering.',
  showLatestArrivals: true,
  showPopularOutfits: true,
  showGuidesHub: true,
  showAffiliateStrip: true,
};

export const DEFAULT_NAVIGATION_ITEMS: Omit<NavigationItem, 'ownerUid' | 'createdAtMs' | 'updatedAtMs'>[] = [
  // Header
  { id: 'nav_header_women', label: 'Women', href: '/women', view: 'women', slug: '', location: 'header', order: 0, visible: true, openInNewTab: false },
  { id: 'nav_header_men', label: 'Men', href: '/men', view: 'men', slug: '', location: 'header', order: 1, visible: true, openInNewTab: false },
  { id: 'nav_header_children', label: 'Children', href: '/children', view: 'children', slug: '', location: 'header', order: 2, visible: true, openInNewTab: false },
  { id: 'nav_header_collections', label: 'Collections', href: '/#fashion-collections', view: 'collections-anchor', slug: '', location: 'header', order: 3, visible: true, openInNewTab: false },
  { id: 'nav_header_guides', label: 'Fabric Guides', href: '/fabric-guides', view: 'fabric-guides', slug: '', location: 'header', order: 4, visible: true, openInNewTab: false },

  // Footer Shop
  { id: 'nav_fshop_home', label: 'Marketplace Home', href: '/', view: 'home', slug: '', location: 'footer_shop', order: 0, visible: true, openInNewTab: false },
  { id: 'nav_fshop_women', label: 'Women', href: '/women', view: 'women', slug: '', location: 'footer_shop', order: 1, visible: true, openInNewTab: false },
  { id: 'nav_fshop_men', label: 'Men', href: '/men', view: 'men', slug: '', location: 'footer_shop', order: 2, visible: true, openInNewTab: false },
  { id: 'nav_fshop_children', label: 'Children', href: '/children', view: 'children', slug: '', location: 'footer_shop', order: 3, visible: true, openInNewTab: false },
  { id: 'nav_fshop_fabrics', label: 'Fabrics', href: '/collections/fabrics', view: 'collection', slug: 'fabrics', location: 'footer_shop', order: 4, visible: true, openInNewTab: false },
  { id: 'nav_fshop_summer', label: 'Summer Outfits', href: '/collections/summer-outfits', view: 'collection', slug: 'summer-outfits', location: 'footer_shop', order: 5, visible: true, openInNewTab: false },
  { id: 'nav_fshop_winter', label: 'Winter Outfits', href: '/collections/winter-outfits', view: 'collection', slug: 'winter-outfits', location: 'footer_shop', order: 6, visible: true, openInNewTab: false },

  // Footer Guides
  { id: 'nav_fguide_hub', label: 'Fabric Guides Hub', href: '/fabric-guides', view: 'fabric-guides', slug: '', location: 'footer_guides', order: 0, visible: true, openInNewTab: false },
  { id: 'nav_fguide_lib', label: 'Fabric Library (38+ Types)', href: '/fabrics', view: 'fabrics', slug: '', location: 'footer_guides', order: 1, visible: true, openInNewTab: false },
  { id: 'nav_fguide_comp', label: 'Fabric Comparisons', href: '/comparisons', view: 'comparisons', slug: '', location: 'footer_guides', order: 2, visible: true, openInNewTab: false },
  { id: 'nav_fguide_care', label: 'Fabric Care', href: '/care', view: 'care', slug: '', location: 'footer_guides', order: 3, visible: true, openInNewTab: false },
  { id: 'nav_fguide_glossary', label: 'Textile Glossary', href: '/glossary', view: 'glossary', slug: '', location: 'footer_guides', order: 4, visible: true, openInNewTab: false },
  { id: 'nav_fguide_pk', label: 'Pakistani Fabrics Heritage', href: '/pakistani', view: 'pakistani', slug: '', location: 'footer_guides', order: 5, visible: true, openInNewTab: false },
  { id: 'nav_fguide_tools', label: 'GSM & Yardage Calculators', href: '/tools', view: 'tools', slug: '', location: 'footer_guides', order: 6, visible: true, openInNewTab: false },
  { id: 'nav_fguide_articles', label: 'Textile Knowledge Articles', href: '/articles', view: 'articles', slug: '', location: 'footer_guides', order: 7, visible: true, openInNewTab: false },

  // Footer Info
  { id: 'nav_finfo_about', label: 'About', href: '/about', view: 'about', slug: '', location: 'footer_info', order: 0, visible: true, openInNewTab: false },
  { id: 'nav_finfo_contact', label: 'Contact', href: '/contact', view: 'contact', slug: '', location: 'footer_info', order: 1, visible: true, openInNewTab: false },
  { id: 'nav_finfo_privacy', label: 'Privacy Policy', href: '/privacy-policy', view: 'privacy-policy', slug: '', location: 'footer_info', order: 2, visible: true, openInNewTab: false },
  { id: 'nav_finfo_aff', label: 'Affiliate Disclosure', href: '/affiliate-disclosure', view: 'affiliate-disclosure', slug: '', location: 'footer_info', order: 3, visible: true, openInNewTab: false },
  { id: 'nav_finfo_terms', label: 'Terms', href: '/terms', view: 'terms', slug: '', location: 'footer_info', order: 4, visible: true, openInNewTab: false },
  { id: 'nav_finfo_editorial', label: 'Editorial Policy', href: '/editorial-policy', view: 'editorial-policy', slug: '', location: 'footer_info', order: 5, visible: true, openInNewTab: false },
  { id: 'nav_finfo_ad', label: 'Ad Policy', href: '/advertising-policy', view: 'advertising-policy', slug: '', location: 'footer_info', order: 6, visible: true, openInNewTab: false },
  { id: 'nav_finfo_disc', label: 'Disclaimer', href: '/disclaimer', view: 'disclaimer', slug: '', location: 'footer_info', order: 7, visible: true, openInNewTab: false },
  { id: 'nav_finfo_cookie', label: 'Cookies', href: '/cookie-policy', view: 'cookie-policy', slug: '', location: 'footer_info', order: 8, visible: true, openInNewTab: false },
  { id: 'nav_finfo_sitemap', label: 'Sitemap', href: '/sitemap', view: 'sitemap', slug: '', location: 'footer_info', order: 9, visible: true, openInNewTab: false },
];

export function cmsArticleToArticle(cms: CmsArticle): Article {
  const { html, tableOfContents } = extractTocAndAddIds(cms.contentHtml);
  return {
    id: cms.id,
    slug: cms.slug,
    title: cms.title,
    subtitle: cms.subtitle || undefined,
    category: (cms.category as ContentCategory) || 'Fabric Guides',
    author: {
      name: cms.authorName || 'Elite Fabrics Editorial Team',
      role: cms.authorRole || 'Textile Editorial Desk',
      avatar: cms.authorAvatar || '/images/elite-fabrics-logo.png',
    },
    publishDate: cms.publishDate || new Date().toISOString().slice(0, 10),
    updatedDate: cms.updatedDate || cms.publishDate || new Date().toISOString().slice(0, 10),
    readTime: cms.readTime || '5 min read',
    excerpt: cms.excerpt || cms.metaDescription || cms.title,
    seoTitle: cms.seoTitle || undefined,
    metaDescription: cms.metaDescription || undefined,
    featuredImage: cms.featuredImage || '/images/elite-fabrics-logo.png',
    imageAlt: cms.imageAlt || cms.title,
    imageCaption: cms.imageCaption || '',
    tableOfContents,
    contentHtml: html,
    tags: Array.isArray(cms.tags) ? cms.tags : [],
    relatedSlugs: [],
  };
}

/**
 * Merges published Firestore CMS articles with the preserved static article archive.
 * Any Firestore article matching a static slug overrides the static copy seamlessly.
 */
export function mergeArticles(staticArticles: Article[], cmsArticles: CmsArticle[]): Article[] {
  const bySlug = new Map<string, Article>();
  staticArticles.forEach((a) => bySlug.set(a.slug, a));
  cmsArticles.forEach((cms) => {
    if (cms.published && cms.slug) {
      bySlug.set(cms.slug, cmsArticleToArticle(cms));
    }
  });
  return Array.from(bySlug.values());
}
