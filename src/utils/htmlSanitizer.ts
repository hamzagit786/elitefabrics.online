import { TableOfContentsItem } from '../types';

const ALLOWED_TAGS = new Set([
  'h1', 'h2', 'h3', 'h4', 'p', 'br', 'hr',
  'strong', 'b', 'em', 'i', 'u', 's',
  'ul', 'ol', 'li', 'blockquote', 'pre', 'code',
  'a', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'figure', 'figcaption', 'div', 'span',
]);

const DROP_WITH_CONTENT_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'form', 'textarea', 'select', 'button',
]);

const ALLOWED_ATTRS_BY_TAG: Record<string, Set<string>> = {
  a: new Set(['href', 'title', 'target', 'rel', 'class']),
  img: new Set(['src', 'alt', 'title', 'width', 'height', 'loading', 'class']),
  '*': new Set(['id', 'class']),
};

export function isSafeHrefUrl(raw: string): boolean {
  const val = (raw || '').trim();
  if (!val) return false;
  if (val.startsWith('#') || val.startsWith('/')) {
    return !val.startsWith('//');
  }
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeImageUrl(raw: string): boolean {
  const val = (raw || '').trim();
  if (!val) return false;
  if (val.startsWith('/')) return !val.startsWith('//');
  if (/^data:image\/(jpeg|jpg|png|webp|avif|gif);base64,/i.test(val)) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Sanitizes rich-text HTML authored in the CMS before rendering with dangerouslySetInnerHTML.
 * Removes scripts, iframes, inline event handlers, and dangerous URL protocols.
 */
export function sanitizeRichHtml(input: string): string {
  const html = input || '';
  if (!html.trim()) return '';

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
      .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const sanitizeNode = (node: Node): void => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;

      const el = child as Element;
      const tag = el.tagName.toLowerCase();

      if (DROP_WITH_CONTENT_TAGS.has(tag)) {
        el.remove();
        continue;
      }

      if (!ALLOWED_TAGS.has(tag)) {
        // Unwrap disallowed container tags while sanitizing their children
        sanitizeNode(el);
        const parent = el.parentNode;
        if (parent) {
          while (el.firstChild) {
            parent.insertBefore(el.firstChild, el);
          }
          el.remove();
        }
        continue;
      }

      const tagAllow = ALLOWED_ATTRS_BY_TAG[tag];
      const globalAllow = ALLOWED_ATTRS_BY_TAG['*'];

      for (const attr of Array.from(el.attributes)) {
        const attrName = attr.name.toLowerCase();
        if (attrName.startsWith('on') || attrName === 'style') {
          el.removeAttribute(attr.name);
          continue;
        }
        const allowed = (tagAllow && tagAllow.has(attrName)) || globalAllow.has(attrName);
        if (!allowed) {
          el.removeAttribute(attr.name);
          continue;
        }
        if (tag === 'a' && attrName === 'href' && !isSafeHrefUrl(attr.value)) {
          el.removeAttribute('href');
        }
        if (tag === 'img' && attrName === 'src' && !isSafeImageUrl(attr.value)) {
          el.removeAttribute('src');
        }
      }

      if (tag === 'a') {
        const href = el.getAttribute('href') || '';
        if (/^https?:\/\//i.test(href) && !href.startsWith('https://elitefabrics.online')) {
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener noreferrer');
        }
      }

      sanitizeNode(el);
    }
  };

  sanitizeNode(doc.body);
  return doc.body.innerHTML;
}

/**
 * Generates an automatic Table of Contents from H2 and H3 headings in HTML content
 * and ensures headings have slugified IDs.
 */
export function extractTocAndAddIds(rawHtml: string): {
  html: string;
  tableOfContents: TableOfContentsItem[];
} {
  const clean = sanitizeRichHtml(rawHtml);
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return { html: clean, tableOfContents: [] };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(clean, 'text/html');
  const toc: TableOfContentsItem[] = [];
  const usedIds = new Set<string>();

  doc.body.querySelectorAll('h2, h3').forEach((heading, idx) => {
    const text = (heading.textContent || '').trim();
    if (!text) return;
    let id = heading.getAttribute('id') || text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (!id) id = `section-${idx + 1}`;
    let uniqueId = id;
    let count = 2;
    while (usedIds.has(uniqueId)) {
      uniqueId = `${id}-${count++}`;
    }
    usedIds.add(uniqueId);
    heading.setAttribute('id', uniqueId);
    toc.push({
      id: uniqueId,
      title: text,
      level: heading.tagName.toLowerCase() === 'h3' ? 3 : 2,
    });
  });

  return { html: doc.body.innerHTML, tableOfContents: toc };
}

export function estimateReadTime(html: string): string {
  const text = (html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const words = text ? text.split(' ').length : 0;
  const mins = Math.max(1, Math.round(words / 200));
  return `${mins} min read`;
}
