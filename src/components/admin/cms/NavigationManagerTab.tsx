import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Edit3, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { NavigationItem, NavLocation } from '../../../types/cms';
import {
  deleteNavigationItem,
  importDefaultNavigationToFirestore,
  reorderNavigationPair,
  saveNavigationItem,
} from '../../../services/cmsService';

interface NavigationManagerTabProps {
  items: NavigationItem[];
  onNotify: (tone: 'success' | 'error', text: string) => void;
}

const LOCATIONS: { key: NavLocation; label: string }[] = [
  { key: 'header', label: 'Header Menu' },
  { key: 'footer_shop', label: 'Footer: Shop' },
  { key: 'footer_guides', label: 'Footer: Fabric Guides' },
  { key: 'footer_info', label: 'Footer: Information' },
];

export const NavigationManagerTab: React.FC<NavigationManagerTabProps> = ({ items, onNotify }) => {
  const [selectedLoc, setSelectedLoc] = useState<NavLocation>('header');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [href, setHref] = useState('/');
  const [view, setView] = useState('');
  const [slug, setSlug] = useState('');
  const [visible, setVisible] = useState(true);
  const [openInNewTab, setOpenInNewTab] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);

  const locationItems = useMemo(
    () => items.filter((i) => i.location === selectedLoc).sort((a, b) => a.order - b.order),
    [items, selectedLoc]
  );

  const resetForm = () => {
    setEditingId(null);
    setLabel('');
    setHref('/');
    setView('');
    setSlug('');
    setVisible(true);
    setOpenInNewTab(false);
  };

  const startEdit = (item: NavigationItem) => {
    setEditingId(item.id);
    setSelectedLoc(item.location);
    setLabel(item.label);
    setHref(item.href);
    setView(item.view);
    setSlug(item.slug);
    setVisible(item.visible);
    setOpenInNewTab(item.openInNewTab);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const nextOrder = editingId
        ? items.find((i) => i.id === editingId)?.order ?? locationItems.length
        : locationItems.length;
      await saveNavigationItem({
        id: editingId || undefined,
        label,
        href,
        view,
        slug,
        location: selectedLoc,
        order: nextOrder,
        visible,
        openInNewTab,
      });
      onNotify('success', editingId ? 'Navigation link updated.' : 'Navigation link added.');
      resetForm();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save navigation link.');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (idx: number, direction: -1 | 1) => {
    const swapIdx = idx + direction;
    if (swapIdx < 0 || swapIdx >= locationItems.length) return;
    try {
      await reorderNavigationPair(locationItems[idx], locationItems[swapIdx]);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to reorder.');
    }
  };

  const handleToggleVisible = async (item: NavigationItem) => {
    try {
      await saveNavigationItem({
        id: item.id,
        label: item.label,
        href: item.href,
        view: item.view,
        slug: item.slug,
        location: item.location,
        order: item.order,
        visible: !item.visible,
        openInNewTab: item.openInNewTab,
      });
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update visibility.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNavigationItem(id);
      onNotify('success', 'Navigation link removed.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete link.');
    }
  };

  const handleImportDefaults = async () => {
    setImporting(true);
    try {
      const count = await importDefaultNavigationToFirestore();
      onNotify('success', `Imported ${count} default navigation links into Firestore for editing.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to import defaults.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-serif-heading font-bold text-[#0F1115]">Navigation Menus</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Customize header and footer navigation links live. Built-in menus remain active until you add or import links here.
          </p>
        </div>
        {items.length === 0 && (
          <button
            type="button"
            disabled={importing}
            onClick={handleImportDefaults}
            className="px-4 py-2.5 bg-[#1E3A5F] hover:bg-[#0F1115] text-white text-xs font-bold rounded-md inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {importing ? 'Importing...' : 'Load Current Default Menus'}
          </button>
        )}
      </div>

      {/* Location tabs */}
      <div className="flex flex-wrap gap-2">
        {LOCATIONS.map((loc) => (
          <button
            key={loc.key}
            type="button"
            onClick={() => {
              setSelectedLoc(loc.key);
              resetForm();
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer ${
              selectedLoc === loc.key ? 'bg-[#0F1115] text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {loc.label} ({items.filter((i) => i.location === loc.key).length})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSave} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
          <h3 className="text-sm font-bold text-[#0F1115]">
            {editingId ? 'Edit Menu Link' : 'Add Menu Link'}
          </h3>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Label *</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Summer Sale"
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Link Path or URL *</label>
            <input
              type="text"
              value={href}
              onChange={(e) => setHref(e.target.value)}
              placeholder="/collections/summer-outfits or /p/my-page or https://..."
              className="w-full px-3 py-2 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Internal View (optional)</label>
              <input
                type="text"
                value={view}
                onChange={(e) => setView(e.target.value)}
                placeholder="women, collection, page..."
                className="w-full px-2.5 py-1.5 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Slug (optional)</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="summer-outfits"
                className="w-full px-2.5 py-1.5 bg-[#F8F9FB] border border-slate-300 rounded-md text-xs"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-4 pt-1 text-xs">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
              Visible publicly
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={openInNewTab} onChange={(e) => setOpenInNewTab(e.target.checked)} />
              Open in new tab
            </label>
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-bold rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> {editingId ? 'Update Link' : 'Add Link'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-md cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
          {locationItems.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No custom links in this menu yet. Add one on the left or import the default menus above.
            </div>
          ) : (
            locationItems.map((item, idx) => (
              <div key={item.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#0F1115] truncate">{item.label}</span>
                    {!item.visible && (
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded">
                        Hidden
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 font-mono truncate">{item.href}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    className="p-1.5 text-slate-500 hover:text-[#0F1115] disabled:opacity-30 cursor-pointer"
                    aria-label="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === locationItems.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    className="p-1.5 text-slate-500 hover:text-[#0F1115] disabled:opacity-30 cursor-pointer"
                    aria-label="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleVisible(item)}
                    className="p-1.5 text-slate-500 hover:text-[#1E3A5F] cursor-pointer"
                    aria-label="Toggle visibility"
                  >
                    {item.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="p-1.5 text-slate-500 hover:text-[#0F1115] cursor-pointer"
                    aria-label="Edit link"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-slate-500 hover:text-[#C81E2B] cursor-pointer"
                    aria-label="Delete link"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
