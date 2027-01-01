import React, { useRef, useState } from 'react';
import { Check, Image as ImageIcon, Link2, Upload, X } from 'lucide-react';
import { MediaAsset, MediaFolder } from '../../../types/cms';
import { registerExternalMediaUrl, uploadAndRegisterMedia } from '../../../services/cmsService';
import {
  COMPRESSION_PRESETS,
  formatByteSize,
  formatCompressionSummary,
} from '../../../utils/imageCompression';

interface MediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (asset: { url: string; alt: string; name: string }) => void;
  mediaItems: MediaAsset[];
  defaultFolder?: MediaFolder;
  title?: string;
  maxCharsLimit?: number;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  onMediaAdded?: (asset: MediaAsset) => void;
}

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  mediaItems,
  defaultFolder = 'general',
  title = 'Select or Upload Image',
  maxCharsLimit,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  onMediaAdded,
}) => {
  const [folderFilter, setFolderFilter] = useState<'all' | MediaFolder>('all');
  const [uploadFolder, setUploadFolder] = useState<MediaFolder>(defaultFolder);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [urlAlt, setUrlAlt] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const activePreset = COMPRESSION_PRESETS[uploadFolder];
  const effectiveMaxChars = maxCharsLimit ?? activePreset.maxChars;
  const effectiveMaxKb = Math.round((effectiveMaxChars * 0.75) / 1024);

  const filtered = mediaItems.filter((m) => folderFilter === 'all' || m.folder === folderFilter);

  const isAssetTooLarge = (item: MediaAsset): boolean => {
    if (!item.url.startsWith('data:image/')) return false;
    return item.url.length > effectiveMaxChars;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setStatusNote(null);
    setUploading(true);
    setProgress(0);
    try {
      const { asset, compression } = await uploadAndRegisterMedia(
        file,
        uploadFolder,
        undefined,
        setProgress
      );
      if (onMediaAdded) onMediaAdded(asset);

      if (maxCharsLimit && asset.url.length > maxCharsLimit) {
        const limitKb = Math.round((maxCharsLimit * 0.75) / 1024);
        const actualKb = Math.round(compression.estimatedBinaryBytes / 1024);
        setError(
          `Saved to Media Library (${actualKb} KB), but this slot only allows up to ~${limitKb} KB. Please pick a smaller image or paste an HTTPS URL.`
        );
        return;
      }

      setStatusNote(
        `Compressed & saved: ${formatCompressionSummary(compression)}${compression.warning ? ` — ${compression.warning}` : ''}`
      );
      onSelect({ url: asset.url, alt: asset.alt, name: asset.name });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image compression or upload failed.');
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleAddExternalUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusNote(null);
    const trimmed = urlInput.trim();
    if (!(trimmed.startsWith('https://') || (trimmed.startsWith('/') && !trimmed.startsWith('//')))) {
      setError('Please enter a valid https:// image URL or root-relative /path.');
      return;
    }
    setUploading(true);
    try {
      const asset = await registerExternalMediaUrl({
        name: urlAlt.trim() || trimmed.split('/').pop() || 'External Image',
        url: trimmed,
        alt: urlAlt.trim() || 'Storefront image',
        folder: uploadFolder,
      });
      if (onMediaAdded) onMediaAdded(asset);
      onSelect({ url: asset.url, alt: asset.alt, name: asset.name });
      setUrlInput('');
      setUrlAlt('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save image URL.');
    } finally {
      setUploading(false);
    }
  };

  const handleSelectExisting = (item: MediaAsset) => {
    if (isAssetTooLarge(item)) {
      const actualKb = Math.round((item.url.length * 0.75) / 1024);
      setError(
        `"${item.name}" is ~${actualKb} KB, which exceeds this slot's ~${effectiveMaxKb} KB Firestore limit. Upload directly into "${defaultFolder}" or use a free HTTPS URL instead.`
      );
      return;
    }
    setError(null);
    onSelect({ url: item.url, alt: item.alt, name: item.name });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-serif-heading font-bold text-[#0F1115]">{title}</h3>
            <p className="text-xs text-slate-500">
              Auto-compressed images saved in Firestore (no Storage/Blaze needed) or paste any HTTPS URL
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-slate-500 hover:text-[#0F1115] hover:bg-slate-100 cursor-pointer"
            aria-label="Close media picker"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {error}
            </div>
          )}
          {statusNote && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
              {statusNote}
            </div>
          )}

          {/* Upload & URL row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 bg-[#F8F9FB] border border-dashed border-slate-300 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F1115] flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-[#C81E2B]" />
                  Upload &amp; Auto-Compress
                </span>
                <select
                  value={uploadFolder}
                  onChange={(e) => setUploadFolder(e.target.value as MediaFolder)}
                  className="text-[11px] px-2 py-1 bg-white border border-slate-300 rounded"
                >
                  <option value="articles">articles (~135 KB)</option>
                  <option value="products">products (~240 KB)</option>
                  <option value="banners">banners (~97 KB)</option>
                  <option value="branding">branding (~90 KB)</option>
                  <option value="general">general (~180 KB)</option>
                </select>
              </div>
              <p className="text-[11px] text-slate-500">
                Max input 10 MB → auto-resized to {activePreset.maxDim}px &amp; compressed for Firestore.
              </p>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="w-full py-2.5 px-3 bg-[#0F1115] hover:bg-[#C81E2B] disabled:opacity-60 text-white text-xs font-semibold rounded-md cursor-pointer transition-colors"
              >
                {uploading ? `Compressing & saving... ${progress}%` : 'Choose Image File'}
              </button>
            </div>

            <form onSubmit={handleAddExternalUrl} className="p-3.5 bg-[#F8F9FB] border border-slate-200 rounded-xl space-y-2">
              <span className="text-xs font-bold text-[#0F1115] flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#1E3A5F]" />
                Or Use HTTPS Image URL (Recommended for Large Banners)
              </span>
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://... or /images/..."
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={urlAlt}
                  onChange={(e) => setUrlAlt(e.target.value)}
                  placeholder="Alt text description"
                  className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
                <button
                  type="submit"
                  disabled={uploading || !urlInput.trim()}
                  className="px-3 py-1.5 bg-[#1E3A5F] hover:bg-[#0F1115] disabled:opacity-50 text-white text-xs font-semibold rounded cursor-pointer"
                >
                  Save &amp; Use
                </button>
              </div>
            </form>
          </div>

          {/* Filter tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'articles', 'products', 'banners', 'branding', 'general'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFolderFilter(f)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                    folderFilter === f
                      ? 'bg-[#0F1115] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-500">
              Showing {filtered.length} loaded {filtered.length === 1 ? 'asset' : 'assets'}
            </span>
          </div>

          {/* Grid */}
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl space-y-2">
              <ImageIcon className="w-8 h-8 text-slate-300 mx-auto" />
              <p>No images in this folder yet. Upload an image above or paste an HTTPS URL.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filtered.map((item) => {
                  const tooLarge = isAssetTooLarge(item);
                  const sourceLabel =
                    item.sourceType === 'inline'
                      ? `Firestore · ${formatByteSize(item.sizeBytes)}`
                      : item.sourceType === 'storage'
                        ? 'Storage (legacy)'
                        : 'HTTPS / Path';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectExisting(item)}
                      className={`group text-left bg-white border rounded-lg overflow-hidden transition-colors cursor-pointer ${
                        tooLarge
                          ? 'border-amber-300 opacity-75 hover:border-amber-500'
                          : 'border-slate-200 hover:border-[#C81E2B]'
                      }`}
                    >
                      <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                        <img
                          src={item.url}
                          alt={item.alt || item.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        {!tooLarge && (
                          <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#0F1115]/80 text-white hidden group-hover:flex items-center justify-center">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <div className="p-2">
                        <p className="text-[11px] font-semibold text-[#0F1115] truncate">{item.name}</p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {item.folder} · {tooLarge ? 'Too large for slot' : sourceLabel}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {hasMore && onLoadMore && (
                <div className="text-center pt-1">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={onLoadMore}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 text-xs font-semibold text-[#0F1115] rounded-md cursor-pointer"
                  >
                    {loadingMore ? 'Loading more...' : 'Load More Images'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
