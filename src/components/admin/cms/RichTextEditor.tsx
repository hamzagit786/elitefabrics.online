import React, { useRef, useState } from 'react';
import {
  Bold,
  Code,
  Eye,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
} from 'lucide-react';
import { sanitizeRichHtml } from '../../../utils/htmlSanitizer';
import { MediaAsset, MediaFolder } from '../../../types/cms';
import {
  COMPRESSION_PRESETS,
  formatByteSize,
  MAX_CONTENT_HTML_CHARS,
} from '../../../utils/imageCompression';
import { MediaPickerModal } from './MediaPickerModal';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  mediaItems: MediaAsset[];
  defaultFolder?: MediaFolder;
  placeholder?: string;
  hasMoreMedia?: boolean;
  loadingMoreMedia?: boolean;
  onLoadMoreMedia?: () => void;
  onMediaAdded?: (asset: MediaAsset) => void;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  mediaItems,
  defaultFolder = 'articles',
  placeholder = 'Write your article or page content here...',
  hasMoreMedia = false,
  loadingMoreMedia = false,
  onLoadMoreMedia,
  onMediaAdded,
}) => {
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const wrapSelection = (before: string, after: string, fallbackText = 'text') => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}\n${before}${fallbackText}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || fallbackText;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    }, 0);
  };

  const insertBlock = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}\n${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const next = `${value.slice(0, start)}\n${snippet}\n${value.slice(start)}`;
    onChange(next);
    setTimeout(() => {
      el.focus();
    }, 0);
  };

  const handleInsertLink = () => {
    const url = window.prompt('Enter URL (https://... or /path):', 'https://');
    if (!url || !url.trim()) return;
    const trimmed = url.trim();
    if (!(trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/') || trimmed.startsWith('#'))) {
      return;
    }
    wrapSelection(`<a href="${trimmed}">`, '</a>', 'link text');
  };

  const handleInsertImage = (asset: { url: string; alt: string }) => {
    setInlineError(null);
    const safeAlt = (asset.alt || 'Elite Fabrics image').replace(/"/g, '&quot;');
    const snippet = `<figure class="my-6">\n  <img src="${asset.url}" alt="${safeAlt}" loading="lazy" class="w-full rounded-lg border border-slate-200" />\n  <figcaption class="text-xs text-slate-500 mt-2 italic">${safeAlt}</figcaption>\n</figure>`;

    if (value.length + snippet.length + 2 > MAX_CONTENT_HTML_CHARS) {
      setInlineError(
        `Cannot insert this image because total HTML content would exceed the ${formatByteSize(MAX_CONTENT_HTML_CHARS)} Firestore limit. Use an external HTTPS image URL for multi-image posts.`
      );
      return;
    }
    insertBlock(snippet);
  };

  const toolbarButtons = [
    { label: 'Heading 2', icon: Heading2, action: () => wrapSelection('\n<h2>', '</h2>\n', 'Section Heading') },
    { label: 'Heading 3', icon: Heading3, action: () => wrapSelection('\n<h3>', '</h3>\n', 'Subheading') },
    { label: 'Bold', icon: Bold, action: () => wrapSelection('<strong>', '</strong>', 'bold text') },
    { label: 'Italic', icon: Italic, action: () => wrapSelection('<em>', '</em>', 'italic text') },
    { label: 'Paragraph', icon: Code, action: () => wrapSelection('\n<p>', '</p>\n', 'Paragraph text here.') },
    { label: 'Bullet List', icon: List, action: () => insertBlock('<ul>\n  <li>First item</li>\n  <li>Second item</li>\n</ul>') },
    { label: 'Numbered List', icon: ListOrdered, action: () => insertBlock('<ol>\n  <li>Step one</li>\n  <li>Step two</li>\n</ol>') },
    { label: 'Quote', icon: Quote, action: () => wrapSelection('\n<blockquote>', '</blockquote>\n', 'Notable quote or takeaway.') },
    { label: 'Divider', icon: Minus, action: () => insertBlock('<hr />') },
    { label: 'Insert Link', icon: Link2, action: handleInsertLink },
    { label: 'Insert Image', icon: ImageIcon, action: () => setIsMediaOpen(true) },
  ];

  const htmlPct = Math.min(100, Math.round((value.length / MAX_CONTENT_HTML_CHARS) * 100));

  return (
    <div className="border border-slate-300 rounded-xl overflow-hidden bg-white">
      <div className="px-3 py-2 bg-[#F8F9FB] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {toolbarButtons.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.label}
                type="button"
                title={btn.label}
                disabled={mode === 'preview'}
                onClick={btn.action}
                className="p-1.5 rounded hover:bg-slate-200 disabled:opacity-40 text-slate-700 hover:text-[#0F1115] cursor-pointer transition-colors"
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-md p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('write')}
            className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
              mode === 'write' ? 'bg-[#0F1115] text-white' : 'text-slate-600 hover:text-[#0F1115]'
            }`}
          >
            Edit HTML
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`px-2.5 py-1 rounded font-semibold inline-flex items-center gap-1 cursor-pointer ${
              mode === 'preview' ? 'bg-[#1E3A5F] text-white' : 'text-slate-600 hover:text-[#0F1115]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
        </div>
      </div>

      {inlineError && (
        <div className="px-3 py-2 bg-red-50 border-b border-red-200 text-xs text-red-800">
          {inlineError}
        </div>
      )}

      {mode === 'write' ? (
        <textarea
          ref={textareaRef}
          rows={14}
          value={value}
          onChange={(e) => {
            setInlineError(null);
            onChange(e.target.value);
          }}
          placeholder={placeholder}
          className="w-full p-4 font-mono text-xs sm:text-sm text-[#0F1115] leading-relaxed focus:outline-none resize-y"
        />
      ) : (
        <div
          className="p-5 min-h-[280px] max-h-[520px] overflow-y-auto space-y-4 text-sm sm:text-base text-[#2B2723] leading-relaxed [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-5 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:border-[#C81E2B] [&_blockquote]:pl-4 [&_blockquote]:italic [&_a]:text-[#1E3A5F] [&_a]:underline"
          dangerouslySetInnerHTML={{
            __html: sanitizeRichHtml(value) || '<p class="text-slate-400 italic">Nothing to preview yet.</p>',
          }}
        />
      )}

      <div className="px-3 py-1.5 bg-[#F8F9FB] border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
        <span>Tip: For multi-image articles, paste HTTPS image URLs to stay well below Firestore limits.</span>
        <span className={htmlPct > 85 ? 'font-bold text-[#C81E2B]' : 'font-tabular'}>
          {formatByteSize(value.length)} / {formatByteSize(MAX_CONTENT_HTML_CHARS)} ({htmlPct}%)
        </span>
      </div>

      <MediaPickerModal
        isOpen={isMediaOpen}
        onClose={() => setIsMediaOpen(false)}
        onSelect={handleInsertImage}
        mediaItems={mediaItems}
        defaultFolder={defaultFolder}
        maxCharsLimit={COMPRESSION_PRESETS.inline.maxChars}
        hasMore={hasMoreMedia}
        loadingMore={loadingMoreMedia}
        onLoadMore={onLoadMoreMedia}
        onMediaAdded={onMediaAdded}
        title="Insert Image into Content"
      />
    </div>
  );
};
