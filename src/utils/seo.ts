export interface DocumentSEOConfig {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType?: 'website' | 'article' | 'product';
  ogImage?: string;
  publishedTime?: string;
  modifiedTime?: string;
  authorName?: string;
  noindex?: boolean;
  schema?: Record<string, any> | Record<string, any>[];
}

export function updateDocumentSEO(config: DocumentSEOConfig): void {
  if (typeof document === 'undefined') return;

  document.title = config.title;

  const setMetaTag = (attrName: string, attrVal: string, content: string) => {
    let el = document.querySelector(`meta[${attrName}="${attrVal}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attrName, attrVal);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  const robotsContent = config.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  setMetaTag('name', 'robots', robotsContent);
  setMetaTag('name', 'googlebot', robotsContent);
  setMetaTag('name', 'description', config.description);

  const canonicals = document.querySelectorAll('link[rel="canonical"]');
  if (canonicals.length > 1) {
    for (let i = 1; i < canonicals.length; i++) {
      canonicals[i].remove();
    }
  }
  let canonicalLink = document.querySelector('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', config.canonicalUrl);

  const DEFAULT_OG_IMAGE = 'https://elitefabrics.online/icon-512x512.png';
  const resolvedOgImage = config.ogImage && config.ogImage.startsWith('https://')
    ? config.ogImage
    : DEFAULT_OG_IMAGE;

  setMetaTag('property', 'og:title', config.title);
  setMetaTag('property', 'og:description', config.description);
  setMetaTag('property', 'og:url', config.canonicalUrl);
  setMetaTag('property', 'og:type', config.ogType || 'website');
  setMetaTag('property', 'og:site_name', 'Elite Fabrics');
  setMetaTag('property', 'og:locale', 'en_US');
  setMetaTag('property', 'og:image', resolvedOgImage);
  setMetaTag('property', 'og:image:alt', config.title);

  if (config.publishedTime) {
    setMetaTag('property', 'article:published_time', config.publishedTime);
  }
  if (config.modifiedTime) {
    setMetaTag('property', 'article:modified_time', config.modifiedTime);
  }
  if (config.authorName) {
    setMetaTag('name', 'author', config.authorName);
  }

  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', config.title);
  setMetaTag('name', 'twitter:description', config.description);
  setMetaTag('name', 'twitter:image', resolvedOgImage);
  setMetaTag('name', 'twitter:url', config.canonicalUrl);

  let schemaScript = document.getElementById('dynamic-seo-schema');
  if (!schemaScript) {
    schemaScript = document.createElement('script');
    schemaScript.setAttribute('type', 'application/ld+json');
    schemaScript.setAttribute('id', 'dynamic-seo-schema');
    document.head.appendChild(schemaScript);
  }

  if (config.schema) {
    const formatted = Array.isArray(config.schema)
      ? { '@context': 'https://schema.org', '@graph': config.schema }
      : { '@context': 'https://schema.org', ...config.schema };
    schemaScript.textContent = JSON.stringify(formatted, null, 2);
  } else {
    schemaScript.textContent = JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Elite Fabrics',
        url: 'https://elitefabrics.online/',
      },
      null,
      2
    );
  }

  try {
    if (typeof (window as any).gtag === 'function') {
      (window as any).gtag('event', 'page_view', {
        page_title: config.title,
        page_location: config.canonicalUrl,
      });
    }
  } catch {
    // Ignore analytics errors
  }
}

export const updateStoreSEO = updateDocumentSEO;
