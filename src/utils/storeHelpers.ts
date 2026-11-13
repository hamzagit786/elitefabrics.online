import { ProductAvailability, ProductCategory, ProductCurrency } from '../types';

export const CURRENCY_OPTIONS: { code: ProductCurrency; label: string; symbol: string }[] = [
  { code: 'USD', label: 'USD ($)', symbol: '$' },
  { code: 'GBP', label: 'GBP (£)', symbol: '£' },
  { code: 'CAD', label: 'CAD (CA$)', symbol: 'CA$' },
  { code: 'EUR', label: 'EUR (€)', symbol: '€' },
  { code: 'PKR', label: 'PKR (Rs)', symbol: 'Rs ' },
  { code: 'INR', label: 'INR (₹)', symbol: '₹' },
];

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  men: 'Men',
  women: 'Women',
  children: 'Children',
};

export const AVAILABILITY_LABELS: Record<ProductAvailability, string> = {
  in_stock: 'In Stock',
  out_of_stock: 'Currently Out of Stock',
  check_amazon: 'Check Availability on Amazon',
};

export function calculateDiscountPercent(regularPrice: number, salePrice: number): number {
  if (!Number.isFinite(regularPrice) || !Number.isFinite(salePrice)) return 0;
  if (regularPrice <= 0 || salePrice <= 0 || salePrice >= regularPrice) return 0;
  const pct = Math.round(((regularPrice - salePrice) / regularPrice) * 100);
  if (pct <= 0) return 0;
  return Math.min(99, pct);
}

export function formatCurrencyPrice(amount: number, currency: ProductCurrency): string {
  if (!Number.isFinite(amount) || amount <= 0) return '';
  const hasDecimals = Math.abs(amount - Math.round(amount)) > 0.001;
  try {
    if (currency === 'PKR') {
      return `Rs ${new Intl.NumberFormat('en-PK', {
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: 2,
      }).format(amount)}`;
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: hasDecimals ? 2 : (currency === 'INR' ? 0 : 2),
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function isValidAmazonAffiliateUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (!parsed.hostname || parsed.hostname.length < 4) return false;
    return true;
  } catch {
    return false;
  }
}

export function isAmazonDomainUrl(url: string): boolean {
  if (!isValidAmazonAffiliateUrl(url)) return false;
  try {
    const host = new URL(url.trim()).hostname.toLowerCase();
    return (
      host === 'amzn.to' ||
      host.endsWith('.amzn.to') ||
      host.includes('amazon.') ||
      host === 'a.co' ||
      host.endsWith('.a.co')
    );
  } catch {
    return false;
  }
}

export function slugifyProductName(text: string): string {
  const cleaned = text
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
  return cleaned || 'outfit-item';
}

export function sanitizeListTags(input: string, maxItems = 20, maxItemLen = 60): string[] {
  const parts = input
    .split(',')
    .map(item => item.trim())
    .filter(item => item.length > 0)
    .map(item => item.slice(0, maxItemLen));
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(part);
    }
    if (unique.length >= maxItems) break;
  }
  return unique;
}

export async function compressImageFileToDataUri(
  file: File,
  options?: { maxDim?: number; maxChars?: number }
): Promise<string> {
  const maxDim = options?.maxDim ?? 960;
  const maxChars = options?.maxChars ?? 360000;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round((img.width || maxDim) * scale));
        const height = Math.max(1, Math.round((img.height || maxDim) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas image processor is unavailable in this browser.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const qualities = [0.82, 0.72, 0.6, 0.48];
        for (const q of qualities) {
          const webp = canvas.toDataURL('image/webp', q);
          if (webp.startsWith('data:image/webp') && webp.length <= maxChars) {
            resolve(webp);
            return;
          }
          const jpeg = canvas.toDataURL('image/jpeg', q);
          if (jpeg.length <= maxChars) {
            resolve(jpeg);
            return;
          }
        }

        // Final smaller dimension fallback
        const smallCanvas = document.createElement('canvas');
        const smallScale = 0.65;
        smallCanvas.width = Math.max(1, Math.round(width * smallScale));
        smallCanvas.height = Math.max(1, Math.round(height * smallScale));
        const sctx = smallCanvas.getContext('2d');
        if (!sctx) {
          reject(new Error('Could not resize image within storage limits.'));
          return;
        }
        sctx.fillStyle = '#FFFFFF';
        sctx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
        sctx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
        const compressed = smallCanvas.toDataURL('image/jpeg', 0.55);
        if (compressed.length <= maxChars) {
          resolve(compressed);
        } else {
          reject(new Error('Image exceeds maximum compressed storage limit. Please use a smaller image file or an HTTPS image URL.'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function createThumbnailFromSource(source: string): Promise<string> {
  if (!source) return '';
  if (source.startsWith('https://')) {
    return source.slice(0, 220000);
  }
  if (source.length <= 160000) {
    return source;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 520;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const width = Math.max(1, Math.round((img.width || maxDim) * scale));
      const height = Math.max(1, Math.round((img.height || maxDim) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(source.slice(0, 180000));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const thumb = canvas.toDataURL('image/jpeg', 0.68);
      resolve(thumb);
    };
    img.onerror = () => resolve('');
    img.src = source;
  });
}
