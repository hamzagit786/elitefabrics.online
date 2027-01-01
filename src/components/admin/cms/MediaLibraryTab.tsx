import React, { useRef, useState } from 'react';
import {
  Copy,
  Check,
  Image as ImageIcon,
  Link2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { MediaAsset, MediaFolder } from '../../../types/cms';
import {
  deleteMediaAsset,
  registerExternalMediaUrl,
  updateMediaMetadata,
  uploadAndRegisterMedia,
} from '../../../services/cmsService';
import {
  COMPRESSION_PRESETS,
  formatByteSize,
  formatCompressionSummary,
} from '../../../utils/imageCompression';

interface MediaLibraryTabProps {
  mediaItems: MediaAsset[];
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onRefresh: () => void;
  onMediaAdded: (asset: MediaAsset) => void;
  onMediaUpdated: (asset: MediaAsset) => void;
  onMediaDeleted: (id: string) => void;
  onNotify: (tone: 'success' | 'error', text: string) => void;
}

const FOLDERS: MediaFolder[] = ['articles', 'products', 'banners', 'branding', 'general'];

function formatAssetMeta(item: MediaAsset): string {
  if (item.sourceType === 'url') return 'HTTPS / Static';
  if (item.sourceType === 'storage') return item.sizeBytes ? `Storage · ${formatByteSize(item.sizeBytes)}` : 'Storage (legacy)';
  return `Firestore · ${formatByteSize(item.sizeBytes)}`;
}

export const MediaLibraryTab: React.FC<MediaLibraryTabProps> = ({
  mediaItems,
  hasMore,
  loading,
  loadingMore,
  onLoadMore,
  onRefresh,
  onMediaAdded,
  onMediaUpdated,
  onMediaDeleted,
  onNotify,
}) => {
  const [folderFilter, setFolderFilter] = useState<'all' | MediaFolder>('all');
  const [uploadFolder, setUploadFolder] = useState<MediaFolder>('articles');
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [lastCompression, setLastCompression] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<MediaAsset | null>(null);
  const [editName, setEditName] = useState('');
  const [editAlt, setEditAlt] = useState('');
  const [editFolder, setEditFolder] = useState<MediaFolder>('general');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [extUrl, setExtUrl] = useState('');
  const [extName, setExtName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const activePreset = COMPRESSION_PRESETS[uploadFolder];
  const activeLimitKb = Math.round((activePreset.maxChars * 0.75) / 1024);

  const filtered = mediaItems.filter((item) => {
    if (folderFilter !== 'all' && item.folder !== folderFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.alt.toLowerCase().includes(q) ||
      item.folder.includes(q)
    );
  });

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setLastCompression(null);
    let uploadedCount = 0;
    let totalOrig = 0;
    let totalCompressed = 0;
    const warnings: string[] = [];
    const errors: string[] = [];

    try {
      for (const file of Array.from(files)) {
        setProgress(0);
        try {
          const { asset, compression } = await uploadAndRegisterMedia(
            file,
            uploadFolder,
            undefined,
            setProgress
          );
          onMediaAdded(asset);
          uploadedCount++;
          totalOrig += compression.originalBytes;
          totalCompressed += compression.estimatedBinaryBytes;
          if (compression.warning) warnings.push(`${file.name}: ${compression.warning}`);
          if (files.length === 1) {
            setLastCompression(`${file.name}: ${formatCompressionSummary(compression)}`);
          }
        } catch (err) {
          errors.push(err instanceof Error ? err.message : `Failed to process "${file.name}".`);
        }
      }

      if (uploadedCount > 1) {
        const savedPct = totalOrig > 0 ? Math.max(0, Math.round((1 - totalCompressed / totalOrig) * 100)) : 0;
        setLastCompression(
          `${uploadedCount} images compressed: ${formatByteSize(totalOrig)} → ${formatByteSize(totalCompressed)} (saved ${savedPct}%)`
        );
      }

      if (uploadedCount > 0 && errors.length === 0) {
        const suffix = warnings.length > 0 ? ` Note: ${warnings[0]}` : '';
        onNotify(
          'success',
          `Saved ${uploadedCount} compressed image${uploadedCount === 1 ? '' : 's'} in Firestore (${uploadFolder}).${suffix}`
        );
      } else if (uploadedCount > 0 && errors.length > 0) {
        onNotify(
          'error',
          `Saved ${uploadedCount} image(s), ${errors.length} failed: ${errors[0]}`
        );
      } else if (errors.length > 0) {
        onNotify('error', errors[0]);
      }
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleAddExternal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extUrl.trim()) return;
    try {
      const asset = await registerExternalMediaUrl({
        name: extName.trim() || 'External Image',
        url: extUrl.trim(),
        alt: extName.trim() || 'Elite Fabrics asset',
        folder: uploadFolder,
      });
      onMediaAdded(asset);
      setExtUrl('');
      setExtName('');
      onNotify('success', 'External HTTPS image URL saved to Media Library.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save URL.');
    }
  };

  const startEdit = (item: MediaAsset) => {
    setEditing(item);
    setEditName(item.name);
    setEditAlt(item.alt);
    setEditFolder(item.folder);
  };

  const saveEdit = async () => {
    if (!editing) return;
    try {
      const nextName = editName.trim() || editing.name;
      const nextAlt = editAlt.trim();
      await updateMediaMetadata(editing, { name: nextName, alt: nextAlt, folder: editFolder });
      onMediaUpdated({ ...editing, name: nextName, alt: nextAlt, folder: editFolder });
      setEditing(null);
      onNotify('success', 'Media metadata updated.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update media.');
    }
  };

  const handleDelete = async (item: MediaAsset) => {
    try {
      await deleteMediaAsset(item);
      onMediaDeleted(item.id);
      setConfirmDeleteId(null);
      onNotify('success', `Deleted "${item.name}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete media asset.');
    }
  };

  const copyUrl = (item: MediaAsset) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(item.url);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-serif-heading font-bold text-[#0F1115]">Media Library</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Upload auto-compressed images directly into Firestore (no Firebase Storage or Blaze billing required) or register free HTTPS URLs for large banners and animated GIFs.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-md inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <span className="text-xs font-semibold text-slate-500 font-tabular">
            {mediaItems.length} loaded{hasMore ? '+' : ''}
          </span>
        </div>
      </div>

      {lastCompression && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-900">
          Compression summary: {lastCompression}
        </div>
      )}

      {/* Upload + External URL panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFiles(e.dataTransfer.files);
          }}
          className="bg-white border-2 border-dashed border-slate-300 rounded-xl p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#0F1115] flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#C81E2B]" />
              Upload &amp; Auto-Compress to Firestore
            </span>
            <select
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value as MediaFolder)}
              className="text-xs px-2.5 py-1.5 bg-[#F8F9FB] border border-slate-300 rounded-md"
            >
              {FOLDERS.map((f) => (
                <option key={f} value={f}>
                  Folder: {f}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-slate-500">
            JPEG, PNG, WebP, AVIF, or GIF (input max 10 MB). Resized to max <strong>{activePreset.maxDim}px</strong> and compressed under <strong>~{activeLimitKb} KB</strong> for <strong>{uploadFolder}</strong>.
          </p>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            onChange={(e) => handleFiles(e.target.files)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="w-full py-2.5 bg-[#0F1115] hover:bg-[#C81E2B] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider rounded-md cursor-pointer transition-colors"
          >
            {uploading ? `Compressing & saving... ${progress}%` : 'Select Images to Compress & Save'}
          </button>
        </div>

        <form onSubmit={handleAddExternal} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <span className="text-sm font-bold text-[#0F1115] flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#1E3A5F]" />
            Register Free HTTPS Image URL
          </span>
          <p className="text-[11px] text-slate-500">
            Best for high-resolution hero banners, animated GIFs, or high-traffic assets (e.g. GitHub Pages <code>/images/...</code>, Cloudinary, or Cloudflare R2) with zero Firestore read quota cost.
          </p>
          <input
            type="text"
            value={extName}
            onChange={(e) => setExtName(e.target.value)}
            placeholder="Label / Alt description (e.g. Summer Hero Banner)"
            className="w-full px-3 py-2 text-xs bg-[#F8F9FB] border border-slate-300 rounded-md"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={extUrl}
              onChange={(e) => setExtUrl(e.target.value)}
              placeholder="https://... or /images/..."
              className="flex-1 px-3 py-2 text-xs bg-[#F8F9FB] border border-slate-300 rounded-md"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#1E3A5F] hover:bg-[#0F1115] text-white text-xs font-bold rounded-md cursor-pointer whitespace-nowrap"
            >
              Add URL
            </button>
          </div>
        </form>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['all', ...FOLDERS] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFolderFilter(f)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                folderFilter === f ? 'bg-[#0F1115] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search loaded media..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F8F9FB] border border-slate-300 rounded-md"
          />
        </div>
      </div>

      {/* Edit metadata modal */}
      {editing && (
        <div className="bg-white border-2 border-[#1E3A5F] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#0F1115]">Edit Media Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Name"
              className="px-3 py-2 text-xs border border-slate-300 rounded-md"
            />
            <input
              type="text"
              value={editAlt}
              onChange={(e) => setEditAlt(e.target.value)}
              placeholder="Alt text"
              className="px-3 py-2 text-xs border border-slate-300 rounded-md"
            />
            <select
              value={editFolder}
              onChange={(e) => setEditFolder(e.target.value as MediaFolder)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-md"
            >
              {FOLDERS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={saveEdit}
              className="px-4 py-2 bg-[#0F1115] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-md cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Asset Grid */}
      {loading && mediaItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-xs text-slate-500">
          Loading media library...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
          <ImageIcon className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-[#0F1115]">No media assets found</p>
          <p className="text-xs text-slate-500">
            Upload a compressed image above or register an HTTPS URL.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filtered.map((item) => (
              <div key={item.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  <img
                    src={item.url}
                    alt={item.alt || item.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#0F1115] truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{item.alt || 'No alt text'}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1E3A5F] mt-1">
                      {item.folder} · {formatAssetMeta(item)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => copyUrl(item)}
                      className="flex-1 py-1.5 px-2 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 rounded inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedId === item.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === item.id ? 'Copied' : item.sourceType === 'inline' ? 'Copy Data' : 'Copy URL'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="py-1.5 px-2 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                    >
                      Edit
                    </button>
                    {confirmDeleteId === item.id ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="py-1.5 px-2 text-[11px] font-bold bg-[#C81E2B] text-white rounded cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="p-1.5 text-slate-500 hover:text-[#C81E2B] rounded cursor-pointer"
                        aria-label="Delete media"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {hasMore && (
            <div className="text-center pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={onLoadMore}
                className="px-6 py-2.5 bg-white hover:bg-slate-50 disabled:opacity-60 border border-slate-300 text-xs font-bold text-[#0F1115] rounded-md cursor-pointer"
              >
                {loadingMore ? 'Loading more images...' : 'Load More Images'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
