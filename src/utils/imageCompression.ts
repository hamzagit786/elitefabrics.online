export type CompressionTarget =
  | 'products'
  | 'productThumb'
  | 'articles'
  | 'pages'
  | 'banners'
  | 'branding'
  | 'inline'
  | 'general';

export interface CompressionPreset {
  maxDim: number;
  maxChars: number;
  label: string;
  preserveAlpha?: boolean;
}

export const RAW_IMAGE_MAX_BYTES = 10 * 1024 * 1024; // 10 MB max input before compression
export const MAX_CONTENT_HTML_CHARS = 250000;
export const MAX_FIRESTORE_DOC_ESTIMATE_BYTES = 820000; // Safe margin below 1 MiB (1,048,576 bytes)

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

export const COMPRESSION_PRESETS: Record<CompressionTarget, CompressionPreset> = {
  products: {
    maxDim: 960,
    maxChars: 320000,
    label: 'Product image',
  },
  productThumb: {
    maxDim: 520,
    maxChars: 150000,
    label: 'Product thumbnail',
  },
  articles: {
    maxDim: 1000,
    maxChars: 180000,
    label: 'Article featured image',
  },
  pages: {
    maxDim: 1000,
    maxChars: 180000,
    label: 'Page hero image',
  },
  banners: {
    maxDim: 960,
    maxChars: 130000,
    label: 'Homepage banner',
  },
  branding: {
    maxDim: 512,
    maxChars: 120000,
    label: 'Brand logo',
    preserveAlpha: true,
  },
  inline: {
    maxDim: 800,
    maxChars: 120000,
    label: 'Inline content image',
  },
  general: {
    maxDim: 960,
    maxChars: 240000,
    label: 'Media image',
  },
};

export interface CompressedImageResult {
  dataUri: string;
  mimeType: string;
  originalBytes: number;
  compressedChars: number;
  estimatedBinaryBytes: number;
  width: number;
  height: number;
  target: CompressionTarget;
  warning?: string;
}

export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatCompressionSummary(result: CompressedImageResult): string {
  const savedPct =
    result.originalBytes > 0
      ? Math.max(0, Math.round((1 - result.estimatedBinaryBytes / result.originalBytes) * 100))
      : 0;
  return `${formatByteSize(result.originalBytes)} → ${formatByteSize(result.estimatedBinaryBytes)} (${result.width}×${result.height}px, saved ${savedPct}%)`;
}

export function estimateBinaryBytesFromDataUri(dataUri: string): number {
  const commaIdx = dataUri.indexOf(',');
  if (commaIdx < 0) return dataUri.length;
  const base64Len = dataUri.length - commaIdx - 1;
  return Math.max(0, Math.round((base64Len * 3) / 4));
}

export function estimateUtf8Bytes(value: unknown): number {
  try {
    const json = typeof value === 'string' ? value : JSON.stringify(value);
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(json).length;
    }
    return json.length * 2;
  } catch {
    return 0;
  }
}

export function validateImageFieldForFirestore(
  url: string,
  maxChars: number,
  fieldLabel: string
): void {
  const trimmed = (url || '').trim();
  if (!trimmed) return;

  const isHttps = trimmed.startsWith('https://');
  const isRelative = trimmed.startsWith('/') && !trimmed.startsWith('//');
  const isAllowedDataUri = /^data:image\/(jpeg|jpg|png|webp|avif);base64,.+/i.test(trimmed);

  if (!isHttps && !isRelative && !isAllowedDataUri) {
    throw new Error(
      `${fieldLabel} must be an https:// URL, a /path asset, or a compressed JPEG/PNG/WebP/AVIF image.`
    );
  }

  if (isHttps || isRelative) {
    if (trimmed.length > 2000) {
      throw new Error(`${fieldLabel} URL is too long (maximum 2,000 characters).`);
    }
    return;
  }

  if (trimmed.length > maxChars) {
    const maxKb = Math.round((maxChars * 0.75) / 1024);
    const actualKb = Math.round(estimateBinaryBytesFromDataUri(trimmed) / 1024);
    throw new Error(
      `${fieldLabel} is too large for Firestore (${actualKb} KB binary / ${trimmed.length.toLocaleString()} chars; limit is ~${maxKb} KB). Upload a smaller image or use a free HTTPS URL (e.g. Cloudinary or Cloudflare R2).`
    );
  }
}

/**
 * Resizes and compresses an image file in the browser into a Firestore-safe base64 data URI.
 * Automatically rejects unsupported formats and files over 10 MB, and surfaces clear errors
 * if the compressed result still exceeds the target Firestore document cap.
 */
export async function compressImageForFirestore(
  file: File,
  target: CompressionTarget = 'general'
): Promise<CompressedImageResult> {
  const preset = COMPRESSION_PRESETS[target];

  if (!file || !file.type || !ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new Error(
      'Unsupported file format. Please choose a JPEG, PNG, WebP, AVIF, or GIF image.'
    );
  }

  if (file.size <= 0) {
    throw new Error('The selected image file is empty.');
  }

  if (file.size > RAW_IMAGE_MAX_BYTES) {
    throw new Error(
      `File "${file.name}" is ${formatByteSize(file.size)}, which exceeds the 10 MB input limit. Please resize it first or host it on a free external service (like Cloudinary or Cloudflare R2) and paste the HTTPS URL.`
    );
  }

  const isGif = file.type.toLowerCase() === 'image/gif';
  const keepAlpha = Boolean(preset.preserveAlpha || file.type.toLowerCase() === 'image/png');

  return new Promise<CompressedImageResult>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file could not be decoded as a valid image.'));
      img.onload = () => {
        const srcWidth = img.naturalWidth || img.width || preset.maxDim;
        const srcHeight = img.naturalHeight || img.height || preset.maxDim;

        const dimSteps = [
          preset.maxDim,
          Math.round(preset.maxDim * 0.8),
          Math.round(preset.maxDim * 0.65),
          Math.round(preset.maxDim * 0.5),
          Math.round(preset.maxDim * 0.35),
        ].filter((d, idx, arr) => d >= 160 && arr.indexOf(d) === idx);

        const qualities = [0.82, 0.72, 0.62, 0.5, 0.4];

        for (const maxDim of dimSteps) {
          const scale = Math.min(1, maxDim / Math.max(srcWidth, srcHeight));
          const width = Math.max(1, Math.round(srcWidth * scale));
          const height = Math.max(1, Math.round(srcHeight * scale));

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Image compression is not supported in this browser.'));
            return;
          }

          // Preserve transparency for logos/PNGs; fill white background for JPEG fallback
          if (!keepAlpha) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, width, height);
          } else {
            ctx.clearRect(0, 0, width, height);
          }
          ctx.drawImage(img, 0, 0, width, height);

          // Try PNG first only for small branding logos with transparency
          if (preset.preserveAlpha && maxDim <= 512) {
            const pngUri = canvas.toDataURL('image/png');
            if (pngUri.startsWith('data:image/png') && pngUri.length <= preset.maxChars) {
              resolve({
                dataUri: pngUri,
                mimeType: 'image/png',
                originalBytes: file.size,
                compressedChars: pngUri.length,
                estimatedBinaryBytes: estimateBinaryBytesFromDataUri(pngUri),
                width,
                height,
                target,
              });
              return;
            }
          }

          for (const q of qualities) {
            const webpUri = canvas.toDataURL('image/webp', q);
            if (webpUri.startsWith('data:image/webp') && webpUri.length <= preset.maxChars) {
              resolve({
                dataUri: webpUri,
                mimeType: 'image/webp',
                originalBytes: file.size,
                compressedChars: webpUri.length,
                estimatedBinaryBytes: estimateBinaryBytesFromDataUri(webpUri),
                width,
                height,
                target,
                warning: isGif
                  ? 'Animated GIFs are converted to a static compressed frame for Firestore. Use an HTTPS URL to keep animation.'
                  : undefined,
              });
              return;
            }

            if (!keepAlpha) {
              const jpegUri = canvas.toDataURL('image/jpeg', q);
              if (jpegUri.startsWith('data:image/jpeg') && jpegUri.length <= preset.maxChars) {
                resolve({
                  dataUri: jpegUri,
                  mimeType: 'image/jpeg',
                  originalBytes: file.size,
                  compressedChars: jpegUri.length,
                  estimatedBinaryBytes: estimateBinaryBytesFromDataUri(jpegUri),
                  width,
                  height,
                  target,
                  warning: isGif
                    ? 'Animated GIFs are converted to a static compressed frame for Firestore. Use an HTTPS URL to keep animation.'
                    : undefined,
                });
                return;
              }
            }
          }

          // Final opaque JPEG attempt for complex transparent PNGs that stay oversized
          if (keepAlpha) {
            ctx.globalCompositeOperation = 'destination-over';
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, width, height);
            ctx.globalCompositeOperation = 'source-over';
            for (const q of qualities) {
              const jpegUri = canvas.toDataURL('image/jpeg', q);
              if (jpegUri.startsWith('data:image/jpeg') && jpegUri.length <= preset.maxChars) {
                resolve({
                  dataUri: jpegUri,
                  mimeType: 'image/jpeg',
                  originalBytes: file.size,
                  compressedChars: jpegUri.length,
                  estimatedBinaryBytes: estimateBinaryBytesFromDataUri(jpegUri),
                  width,
                  height,
                  target,
                  warning: 'Image was flattened onto a white background to fit within the Firestore size limit.',
                });
                return;
              }
            }
          }
        }

        const maxKb = Math.round((preset.maxChars * 0.75) / 1024);
        reject(
          new Error(
            `"${file.name}" (${formatByteSize(file.size)}) could not be compressed under the ${maxKb} KB ${preset.label.toLowerCase()} limit for Firestore. Try cropping/using a simpler image, or paste a free HTTPS image URL (Cloudinary, Cloudflare R2, or /images/...).`
          )
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
