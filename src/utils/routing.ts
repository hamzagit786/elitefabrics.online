import { ARTICLES } from '../data/articles';
import { FABRICS } from '../data/fabrics';
import { FABRIC_COMPARISONS } from '../data/comparisons';
import { FABRIC_TOOLS } from '../data/tools';

export interface ResolvedRoute {
  view: string;
  slug: string;
  hadHash: boolean;
  canonicalPath: string;
}

export interface ParsedInternalHref {
  view: string;
  slug: string;
  hash: string;
  query: string;
  isExternal: boolean;
}

const VALID_STATIC_VIEWS = new Set([
  'about',
  'contact',
  'blog',
  'articles',
  'fabrics',
  'fabric',
  'article',
  'comparisons',
  'comparison',
  'beginner',
  'guides',
  'timeline',
  'pakistani',
  'industry',
  'textile-industry',
  'sustainable',
  'glossary',
  'resources',
  'trending',
  'care',
  'tools',
  'fabric-finder',
  'quiz',
  'care-symbols',
  'care-symbol-guide',
  'privacy-policy',
  'terms',
  'disclaimer',
  'cookie-policy',
  'editorial-policy',
  'corrections-policy',
  'advertising-policy',
  'partnerships',
  'advertise',
  'sitemap',
]);

const SINGLE_VIEW_ALIASES: Record<string, { view: string; canonicalPath: string }> = {
  'fabric-guide': { view: 'fabric-guides', canonicalPath: '/fabric-guides' },
  'fabric-library': { view: 'fabrics', canonicalPath: '/fabrics' },
  'fabric-care': { view: 'care', canonicalPath: '/care' },
  'textile-glossary': { view: 'glossary', canonicalPath: '/glossary' },
  'pakistani-fabrics': { view: 'pakistani', canonicalPath: '/pakistani' },
  privacy: { view: 'privacy-policy', canonicalPath: '/privacy-policy' },
  'terms-and-conditions': { view: 'terms', canonicalPath: '/terms' },
  'terms-of-service': { view: 'terms', canonicalPath: '/terms' },
  affiliate: { view: 'affiliate-disclosure', canonicalPath: '/affiliate-disclosure' },
  disclosure: { view: 'affiliate-disclosure', canonicalPath: '/affiliate-disclosure' },
  'amazon-disclosure': { view: 'affiliate-disclosure', canonicalPath: '/affiliate-disclosure' },
  'affiliate-policy': { view: 'affiliate-disclosure', canonicalPath: '/affiliate-disclosure' },
  calculators: { view: 'tools', canonicalPath: '/tools' },
  calculator: { view: 'tools', canonicalPath: '/tools' },
  'fabric-tools': { view: 'tools', canonicalPath: '/tools' },
  'fabric-calculators': { view: 'tools', canonicalPath: '/tools' },
  'contact-us': { view: 'contact', canonicalPath: '/contact' },
  'about-us': { view: 'about', canonicalPath: '/about' },
  shop: { view: 'home', canonicalPath: '/' },
  store: { view: 'home', canonicalPath: '/' },
  products: { view: 'home', canonicalPath: '/' },
  'all-products': { view: 'home', canonicalPath: '/' },
};

function sanitizePathSegment(raw: string): string {
  try {
    return decodeURIComponent(raw).trim().toLowerCase();
  } catch {
    return raw.trim().toLowerCase();
  }
}

export function resolveRouteState(pathname: string, hash: string): ResolvedRoute {
  let hadHash = false;
  let hadNormalization = false;
  let raw = (hash || '').replace(/^#\/?/, '');
  if (raw && (hash || '').startsWith('#/')) {
    hadHash = true;
  } else {
    raw = '';
    if (pathname && pathname !== '/') {
      raw = pathname;
    }
  }

  // Strip accidental query string or fragment inside raw path
  raw = raw.split('?')[0].split('#')[0];
  raw = raw.replace(/\/+/g, '/').replace(/^\//, '').replace(/\/+$/, '');

  // Strip trailing /index.html or bare index.html served directly
  if (raw.toLowerCase() === 'index.html') {
    return { view: 'home', slug: '', hadHash: true, canonicalPath: '/' };
  }
  if (raw.toLowerCase().endsWith('/index.html')) {
    raw = raw.slice(0, -'/index.html'.length);
    hadNormalization = true;
  }

  // Normalize leading/trailing slashes and repeated slashes
  const originalCleanPath = (pathname || '').split('?')[0].split('#')[0].replace(/^\//, '').replace(/\/+$/, '');
  const normalizedRaw = raw.toLowerCase();
  if (!hadHash && originalCleanPath && originalCleanPath !== normalizedRaw) {
    hadNormalization = true;
  }

  if (!normalizedRaw || normalizedRaw === 'home') {
    return {
      view: 'home',
      slug: '',
      hadHash: hadHash || hadNormalization || normalizedRaw === 'home',
      canonicalPath: '/',
    };
  }

  const parts = normalizedRaw.split('/').map(sanitizePathSegment).filter(Boolean);
  const view = parts[0] || '';
  const slug = parts[1] || '';
  const extra = parts[2] || '';
  const needsRedirect = hadHash || hadNormalization;

  // Reject unexpected deep trailing segments for single-level routes
  if (extra) {
    return { view: '404', slug: normalizedRaw, hadHash: false, canonicalPath: `/${normalizedRaw}` };
  }

  // Renamed / compatible single-segment aliases (only when no sub-slug)
  if (!slug && SINGLE_VIEW_ALIASES[view]) {
    const alias = SINGLE_VIEW_ALIASES[view];
    return {
      view: alias.view,
      slug: '',
      hadHash: true,
      canonicalPath: alias.canonicalPath,
    };
  }

  // Storefront Category Departments (/men, /women, /children)
  if (view === 'men' || view === 'women' || view === 'children') {
    if (slug) {
      return { view: '404', slug: normalizedRaw, hadHash: false, canonicalPath: `/${normalizedRaw}` };
    }
    return { view, slug: '', hadHash: needsRedirect, canonicalPath: `/${view}` };
  }

  // Individual Storefront Product Detail (/product/:slug)
  if (view === 'product') {
    if (slug) {
      return {
        view: 'product',
        slug,
        hadHash: needsRedirect,
        canonicalPath: `/product/${slug}`,
      };
    }
    return { view: 'home', slug: '', hadHash: true, canonicalPath: '/' };
  }

  // Storefront Collection / Category pages (/collections/:slug)
  if (view === 'collections' || view === 'collection') {
    if (slug) {
      return {
        view: 'collection',
        slug,
        hadHash: needsRedirect || view === 'collection',
        canonicalPath: `/collections/${slug}`,
      };
    }
    return {
      view: 'collection',
      slug: 'summer-outfits',
      hadHash: true,
      canonicalPath: '/collections/summer-outfits',
    };
  }

  // Preserved Textile Hub Showcase (/fabric-guides)
  if (view === 'fabric-guides') {
    if (slug) {
      return { view: '404', slug: normalizedRaw, hadHash: false, canonicalPath: `/${normalizedRaw}` };
    }
    return {
      view: 'fabric-guides',
      slug: '',
      hadHash: needsRedirect,
      canonicalPath: '/fabric-guides',
    };
  }

  // Affiliate & Amazon Associates Disclosure
  if (view === 'affiliate-disclosure') {
    if (slug) {
      return { view: '404', slug: normalizedRaw, hadHash: false, canonicalPath: `/${normalizedRaw}` };
    }
    return {
      view: 'affiliate-disclosure',
      slug: '',
      hadHash: needsRedirect,
      canonicalPath: '/affiliate-disclosure',
    };
  }

  // Dynamic CMS Custom Pages (/p/:slug, /pages/:slug, /page/:slug)
  if (view === 'p' || view === 'pages' || view === 'page') {
    if (slug) {
      return {
        view: 'page',
        slug,
        hadHash: needsRedirect || view !== 'p',
        canonicalPath: `/p/${slug}`,
      };
    }
    return { view: '404', slug: normalizedRaw, hadHash: false, canonicalPath: `/${normalizedRaw}` };
  }

  // Restricted Seller Center Login & Dashboard (/admin/login & /admin)
  if (view === 'admin') {
    if (slug === 'login') {
      return { view: 'admin-login', slug: '', hadHash: needsRedirect, canonicalPath: '/admin/login' };
    }
    if (slug) {
      return { view: 'admin', slug: '', hadHash: true, canonicalPath: '/admin' };
    }
    return { view: 'admin', slug: '', hadHash: needsRedirect, canonicalPath: '/admin' };
  }

  // Handle article routes: /articles, /articles/:slug, /article/:slug, /blog, /blog/:slug
  if (view === 'articles' || view === 'article' || view === 'blog') {
    if (slug) {
      const articleMatch = ARTICLES.find((a) => a.slug === slug);
      if (articleMatch) {
        return {
          view: 'article',
          slug,
          hadHash: needsRedirect || view !== 'articles',
          canonicalPath: `/articles/${slug}`,
        };
      }
      // Cross-category fallback: check comparisons
      const reversedSlug = slug.includes('-vs-') ? slug.split('-vs-').reverse().join('-vs-') : '';
      const compMatch = FABRIC_COMPARISONS.find(
        (c) => c.slug === slug || (reversedSlug && c.slug === reversedSlug)
      );
      if (compMatch) {
        return {
          view: 'comparison',
          slug: compMatch.slug,
          hadHash: true,
          canonicalPath: `/comparison/${compMatch.slug}`,
        };
      }
      // Cross-category fallback: check fabrics
      const fabricMatch = FABRICS.find((f) => f.slug === slug);
      if (fabricMatch) {
        return {
          view: 'fabric',
          slug: fabricMatch.slug,
          hadHash: true,
          canonicalPath: `/fabric/${fabricMatch.slug}`,
        };
      }
      // Cross-category fallback: check tools
      const toolMatch = FABRIC_TOOLS.find((t) => t.slug === slug);
      if (toolMatch) {
        return {
          view: 'tools',
          slug: toolMatch.slug,
          hadHash: true,
          canonicalPath: `/tools/${toolMatch.slug}`,
        };
      }
      // Allow dynamic Firestore CMS articles to resolve cleanly (App renders 404 if missing after load)
      return {
        view: 'article',
        slug,
        hadHash: needsRedirect || view !== 'articles',
        canonicalPath: `/articles/${slug}`,
      };
    }
    return {
      view: 'blog',
      slug: '',
      hadHash: needsRedirect || view !== 'articles',
      canonicalPath: '/articles',
    };
  }

  // Fabric detail routes: /fabric/:slug, /fabric-types/:slug, /fabrics/:slug
  if (view === 'fabric' || view === 'fabric-types' || view === 'fabrics') {
    const normalizedSlug = slug === 'banarasi' ? 'banarsi' : slug;
    if (normalizedSlug) {
      const fabricMatch = FABRICS.find((f) => f.slug === normalizedSlug);
      if (fabricMatch) {
        return {
          view: 'fabric',
          slug: fabricMatch.slug,
          hadHash: needsRedirect || view !== 'fabric' || slug !== fabricMatch.slug,
          canonicalPath: `/fabric/${fabricMatch.slug}`,
        };
      }
      // Cross-category fallback: check articles
      const articleMatch = ARTICLES.find((a) => a.slug === normalizedSlug);
      if (articleMatch) {
        return {
          view: 'article',
          slug: articleMatch.slug,
          hadHash: true,
          canonicalPath: `/articles/${articleMatch.slug}`,
        };
      }
      return { view: '404', slug, hadHash: false, canonicalPath: `/fabric/${slug}` };
    }
    return {
      view: 'fabrics',
      slug: '',
      hadHash: needsRedirect || view !== 'fabrics',
      canonicalPath: '/fabrics',
    };
  }

  // Comparison detail routes: /comparison/:slug or /comparisons/:slug
  if (view === 'comparison' || view === 'comparisons') {
    if (slug) {
      const reversedSlug = slug.includes('-vs-') ? slug.split('-vs-').reverse().join('-vs-') : '';
      const compMatch = FABRIC_COMPARISONS.find(
        (c) => c.slug === slug || (reversedSlug && c.slug === reversedSlug)
      );
      if (compMatch) {
        return {
          view: 'comparison',
          slug: compMatch.slug,
          hadHash: needsRedirect || view !== 'comparison' || slug !== compMatch.slug,
          canonicalPath: `/comparison/${compMatch.slug}`,
        };
      }
      const articleMatch = ARTICLES.find((a) => a.slug === slug);
      if (articleMatch) {
        return {
          view: 'article',
          slug: articleMatch.slug,
          hadHash: true,
          canonicalPath: `/articles/${articleMatch.slug}`,
        };
      }
      return { view: '404', slug, hadHash: false, canonicalPath: `/comparison/${slug}` };
    }
    return {
      view: 'comparisons',
      slug: '',
      hadHash: needsRedirect || view !== 'comparisons',
      canonicalPath: '/comparisons',
    };
  }

  // Tools detail routes: /tools/:slug or /tool/:slug or /tools
  if (view === 'tools' || view === 'tool') {
    if (slug) {
      const normalizedSlug = slug === 'gsm-calculator' ? 'fabric-gsm-calculator' : slug;
      const toolMatch = FABRIC_TOOLS.find((t) => t.slug === normalizedSlug);
      if (toolMatch) {
        return {
          view: 'tools',
          slug: toolMatch.slug,
          hadHash: needsRedirect || view === 'tool' || slug !== toolMatch.slug,
          canonicalPath: `/tools/${toolMatch.slug}`,
        };
      }
      const articleMatch = ARTICLES.find((a) => a.slug === slug);
      if (articleMatch) {
        return {
          view: 'article',
          slug: articleMatch.slug,
          hadHash: true,
          canonicalPath: `/articles/${articleMatch.slug}`,
        };
      }
      return { view: '404', slug, hadHash: false, canonicalPath: `/tools/${slug}` };
    }
    return {
      view: 'tools',
      slug: '',
      hadHash: needsRedirect || view === 'tool',
      canonicalPath: '/tools',
    };
  }

  // Guide aliases
  if (view === 'guide' || view === 'guides') {
    if (slug) {
      const isArticle = ARTICLES.some((a) => a.slug === slug);
      if (isArticle) {
        return { view: 'article', slug, hadHash: true, canonicalPath: `/articles/${slug}` };
      }
      return { view: 'beginner', slug, hadHash: true, canonicalPath: '/beginner' };
    }
    return { view: 'blog', slug: '', hadHash: true, canonicalPath: '/articles' };
  }

  // Direct tool routing aliases like /fabric-gsm-calculator or /gsm-calculator
  const normalizedDirectSlug = view === 'gsm-calculator' ? 'fabric-gsm-calculator' : view;
  const directToolMatch = FABRIC_TOOLS.find((t) => t.slug === normalizedDirectSlug);
  if (directToolMatch) {
    return {
      view: 'tools',
      slug: directToolMatch.slug,
      hadHash: true,
      canonicalPath: `/tools/${directToolMatch.slug}`,
    };
  }

  if (VALID_STATIC_VIEWS.has(view)) {
    const canonicalView = view === 'textile-industry' ? 'industry' : view === 'advertise' ? 'partnerships' : view;
    return {
      view: canonicalView,
      slug,
      hadHash: needsRedirect || canonicalView !== view,
      canonicalPath: slug ? `/${canonicalView}/${slug}` : `/${canonicalView}`,
    };
  }

  return {
    view: '404',
    slug: normalizedRaw,
    hadHash: false,
    canonicalPath: `/${normalizedRaw}`,
  };
}

/**
 * Safely parses any internal CMS/article href (supporting full https://elitefabrics.online URLs,
 * /path/slug, ?query, and #anchor) into view + slug without dropping slugs or breaking on hashes.
 */
export function parseInternalHref(
  href: string,
  explicitView?: string,
  explicitSlug?: string
): ParsedInternalHref {
  const trimmed = (href || '').trim();
  const isOwnDomain = /^https?:\/\/(www\.)?elitefabrics\.online(\/|$)/i.test(trimmed);
  const isExternal = /^https?:\/\//i.test(trimmed) && !isOwnDomain;

  if (isExternal) {
    return { view: explicitView || '', slug: explicitSlug || '', hash: '', query: '', isExternal: true };
  }

  const relative = trimmed.replace(/^https?:\/\/(www\.)?elitefabrics\.online/i, '');
  const hashIdx = relative.indexOf('#');
  const hash = hashIdx >= 0 ? relative.slice(hashIdx + 1) : '';
  const withoutHash = hashIdx >= 0 ? relative.slice(0, hashIdx) : relative;

  const queryIdx = withoutHash.indexOf('?');
  const query = queryIdx >= 0 ? withoutHash.slice(queryIdx + 1) : '';
  const pathPart = (queryIdx >= 0 ? withoutHash.slice(0, queryIdx) : withoutHash)
    .replace(/^\//, '')
    .replace(/\/+$/, '');

  // If anchor targets homepage section
  if ((!pathPart || pathPart === 'home') && hash === 'fashion-collections') {
    return { view: 'collections-anchor', slug: '', hash, query, isExternal: false };
  }

  // Prefer explicit view/slug when provided, otherwise parse from path
  if (explicitView) {
    const resolved = resolveRouteState(
      explicitSlug ? `/${explicitView}/${explicitSlug}` : `/${explicitView}`,
      ''
    );
    // Avoid losing slug when explicitView was set to 'collections-anchor'
    if (explicitView === 'collections-anchor') {
      return { view: 'collections-anchor', slug: '', hash: 'fashion-collections', query, isExternal: false };
    }
    if (resolved.view !== '404') {
      return { view: resolved.view, slug: resolved.slug || explicitSlug || '', hash, query, isExternal: false };
    }
    return { view: explicitView, slug: explicitSlug || '', hash, query, isExternal: false };
  }

  if (!pathPart) {
    return { view: 'home', slug: '', hash, query, isExternal: false };
  }

  const resolved = resolveRouteState(`/${pathPart}`, '');
  return { view: resolved.view, slug: resolved.slug, hash, query, isExternal: false };
}

/**
 * Ensures the footer copyright year stays current dynamically, even when
 * an older year (such as 2026) is stored in Firestore websiteSettings.
 */
export function formatDynamicCopyright(text?: string): string {
  const currentYear = new Date().getFullYear();
  const raw = (text || '').trim();
  if (!raw) {
    return `© ${currentYear} Elite Fabrics. All rights reserved.`;
  }
  if (/©\s*20\d{2}\s*[-–]\s*20\d{2}/.test(raw)) {
    return raw.replace(/(©\s*20\d{2}\s*[-–]\s*)20\d{2}/, `$1${currentYear}`);
  }
  if (/©\s*20\d{2}/.test(raw)) {
    return raw.replace(/©\s*20\d{2}/, `© ${currentYear}`);
  }
  if (/copyright\s+20\d{2}/i.test(raw)) {
    return raw.replace(/(copyright\s+)20\d{2}/i, `$1${currentYear}`);
  }
  return raw;
}
