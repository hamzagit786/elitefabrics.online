import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Layers, BookOpen, Scale, BookA, ArrowRight, ShoppingBag } from 'lucide-react';
import { FABRICS } from '../data/fabrics';
import { ARTICLES } from '../data/articles';
import { FABRIC_COMPARISONS } from '../data/comparisons';
import { GLOSSARY_TERMS } from '../data/glossary';
import { FABRIC_TOOLS } from '../data/tools';
import { Article, Product } from '../types';
import { CATEGORY_LABELS, calculateDiscountPercent, formatCurrencyPrice } from '../utils/storeHelpers';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: string, idOrSlug?: string) => void;
  products?: Product[];
  articles?: Article[];
}

type SearchFilterCategory = 'All' | 'Products' | 'Tools' | 'Articles' | 'Fabrics' | 'Comparisons' | 'Glossary';

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  products = [],
  articles,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<SearchFilterCategory>('All');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.toLowerCase().trim();

  const matchedProducts = q
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            (p.storeCategory || '').toLowerCase().includes(q) ||
            (p.subcategory || '').toLowerCase().includes(q) ||
            (p.productType || '').toLowerCase().includes(q) ||
            (p.brand || '').toLowerCase().includes(q) ||
            (p.material || '').toLowerCase().includes(q) ||
            (p.season || '').toLowerCase().includes(q) ||
            p.collectionTag.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.fabricNote.toLowerCase().includes(q) ||
            p.colors.some((c) => c.toLowerCase().includes(q)) ||
            (p.features || []).some((f) => f.toLowerCase().includes(q))
        )
        .slice(0, 6)
    : [];

  const matchedFabrics = q
    ? FABRICS.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.fiberComposition.toLowerCase().includes(q) ||
          f.commonUses.some((u) => u.toLowerCase().includes(q))
      ).slice(0, 6)
    : [];

  const articleSource = articles && articles.length > 0 ? articles : ARTICLES;
  const matchedArticles = q
    ? articleSource.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q)) ||
          a.category.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q)
      ).slice(0, 6)
    : [];

  const matchedComparisons = q
    ? FABRIC_COMPARISONS.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.fabricA.name.toLowerCase().includes(q) ||
          c.fabricB.name.toLowerCase().includes(q)
      ).slice(0, 4)
    : [];

  const matchedGlossary = q
    ? GLOSSARY_TERMS.filter(
        (g) =>
          g.term.toLowerCase().includes(q) ||
          g.definition.toLowerCase().includes(q)
      ).slice(0, 5)
    : [];

  const matchedTools = q
    ? FABRIC_TOOLS.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.shortDescription.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.features.some((f) => f.toLowerCase().includes(q))
      ).slice(0, 5)
    : [];

  const allKeywords = [
    'Summer Outfits',
    'Winter Outfits',
    'GSM Calculator',
    'Shrinkage Calculator',
    'Cotton GSM',
    'Linen Care',
    'Percale vs Sateen',
    'Pakistani Lawn',
  ];

  const suggestedKeywords =
    q.length >= 1
      ? allKeywords.filter((k) => k.toLowerCase().includes(q) && k.toLowerCase() !== q).slice(0, 4)
      : [];

  const showProducts = (activeCategory === 'All' || activeCategory === 'Products') && matchedProducts.length > 0;
  const showTools = (activeCategory === 'All' || activeCategory === 'Tools') && matchedTools.length > 0;
  const showArticles = (activeCategory === 'All' || activeCategory === 'Articles') && matchedArticles.length > 0;
  const showFabrics = (activeCategory === 'All' || activeCategory === 'Fabrics') && matchedFabrics.length > 0;
  const showComparisons = (activeCategory === 'All' || activeCategory === 'Comparisons') && matchedComparisons.length > 0;
  const showGlossary = (activeCategory === 'All' || activeCategory === 'Glossary') && matchedGlossary.length > 0;

  const totalMatches =
    matchedProducts.length +
    matchedFabrics.length +
    matchedArticles.length +
    matchedComparisons.length +
    matchedGlossary.length +
    matchedTools.length;

  const handleSelect = (view: string, idOrSlug?: string) => {
    onNavigate(view, idOrSlug);
    onClose();
  };

  const handleQuickSearch = (term: string, cat: SearchFilterCategory = 'All') => {
    setQuery(term);
    setActiveCategory(cat);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[#0F1115]/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#F8F9FB] border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center gap-3 bg-white">
          <Search className="w-5 h-5 text-[#1E3A5F] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search outfits, collections, GSM tools, fabric profiles..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full text-sm sm:text-base bg-transparent focus:outline-hidden text-[#0F1115] placeholder-slate-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-slate-500 hover:text-[#0F1115] px-2 py-1 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-[#C81E2B] rounded-md cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Autocomplete Suggestions Strip */}
        {suggestedKeywords.length > 0 && (
          <div className="px-4 py-2 bg-white border-b border-slate-200 flex items-center gap-2 text-xs">
            <span className="text-[11px] uppercase text-[#C81E2B] font-semibold shrink-0">
              Suggestions:
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {suggestedKeywords.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setQuery(k)}
                  className="px-2.5 py-0.5 bg-[#F8F9FB] border border-slate-300 rounded text-xs text-slate-700 hover:border-[#C81E2B] hover:text-[#C81E2B] whitespace-nowrap cursor-pointer"
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Filter Controls */}
        <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto text-xs">
          {(['All', 'Products', 'Tools', 'Articles', 'Fabrics', 'Comparisons', 'Glossary'] as SearchFilterCategory[]).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-[#0F1115] text-white'
                    : 'bg-white text-slate-700 border border-slate-300 hover:border-[#1E3A5F]'
                }`}
              >
                {cat}
              </button>
            )
          )}
        </div>

        {/* Search Results */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          {!query ? (
            <div className="text-center py-6 text-slate-600 space-y-4">
              <p className="font-serif-heading text-lg font-bold text-[#0F1115]">
                Search Store &amp; Fabric Guides
              </p>
              <p className="text-xs max-w-md mx-auto">
                Search outfits across Men&apos;s, Women&apos;s, and Children&apos;s departments alongside 12 calculators, 77+ articles, and 38 fabric profiles.
              </p>

              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSelect('men')}
                  className="px-3.5 py-1.5 bg-[#0F1115] hover:bg-[#C81E2B] text-white rounded text-xs font-semibold cursor-pointer transition-colors"
                >
                  Men
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('women')}
                  className="px-3.5 py-1.5 bg-[#0F1115] hover:bg-[#C81E2B] text-white rounded text-xs font-semibold cursor-pointer transition-colors"
                >
                  Women
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('children')}
                  className="px-3.5 py-1.5 bg-[#0F1115] hover:bg-[#C81E2B] text-white rounded text-xs font-semibold cursor-pointer transition-colors"
                >
                  Children
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('collection', 'summer-outfits')}
                  className="px-3.5 py-1.5 bg-[#1E3A5F] hover:bg-[#0F1115] text-white rounded text-xs font-semibold cursor-pointer transition-colors"
                >
                  Summer Outfits
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('collection', 'winter-outfits')}
                  className="px-3.5 py-1.5 bg-[#1E3A5F] hover:bg-[#0F1115] text-white rounded text-xs font-semibold cursor-pointer transition-colors"
                >
                  Winter Outfits
                </button>
              </div>

              <div className="pt-2">
                <span className="text-[11px] uppercase tracking-wider text-[#C81E2B] font-semibold block mb-2">
                  Popular Guides &amp; Tools
                </span>
                <div className="flex flex-wrap justify-center gap-1.5 text-xs">
                  <button type="button" onClick={() => handleQuickSearch('GSM Calculator', 'Tools')} className="px-2.5 py-1 bg-white border border-slate-300 rounded hover:border-[#0F1115] cursor-pointer">
                    GSM Calculator
                  </button>
                  <button type="button" onClick={() => handleQuickSearch('Cotton GSM', 'Articles')} className="px-2.5 py-1 bg-white border border-slate-300 rounded hover:border-[#0F1115] cursor-pointer">
                    Cotton GSM
                  </button>
                  <button type="button" onClick={() => handleQuickSearch('Shrinkage', 'Tools')} className="px-2.5 py-1 bg-white border border-slate-300 rounded hover:border-[#0F1115] cursor-pointer">
                    Shrinkage Calculator
                  </button>
                  <button type="button" onClick={() => handleQuickSearch('Lawn', 'Fabrics')} className="px-2.5 py-1 bg-white border border-slate-300 rounded hover:border-[#0F1115] cursor-pointer">
                    Pakistani Lawn
                  </button>
                </div>
              </div>
            </div>
          ) : totalMatches === 0 ? (
            <div className="text-center py-8 text-slate-600">
              <p className="font-serif-heading text-base font-bold text-[#0F1115]">
                No matches found for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs mt-1">Try another keyword or switch category filters.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {showProducts && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#C81E2B] font-semibold flex items-center gap-1.5 mb-2">
                    <ShoppingBag className="w-3.5 h-3.5" /> Outfits &amp; Apparel ({matchedProducts.length})
                  </span>
                  <div className="space-y-2">
                    {matchedProducts.map((p) => {
                      const discount = calculateDiscountPercent(p.regularPrice, p.salePrice);
                      const activePrice = discount > 0 ? p.salePrice : p.regularPrice;
                      return (
                        <div
                          key={p.id}
                          onClick={() => handleSelect('product', p.slug)}
                          className="p-3 bg-white hover:bg-slate-50 border border-slate-200 hover:border-[#1E3A5F] rounded-lg cursor-pointer flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {p.primaryImage && (
                              <img
                                src={p.primaryImage}
                                alt={p.name}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded object-cover border border-slate-200 shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <div className="font-sans-display font-bold text-sm text-[#0F1115] truncate">
                                {p.name}
                              </div>
                              <div className="text-xs text-slate-500 font-tabular flex items-center gap-2">
                                <span>{CATEGORY_LABELS[p.category]}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-[#0F1115]">
                                  {formatCurrencyPrice(activePrice, p.currency)}
                                </span>
                                {discount > 0 && (
                                  <span className="text-[#C81E2B] font-semibold">{discount}% OFF</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {showTools && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#1E3A5F] font-semibold flex items-center gap-1.5 mb-2">
                    <Scale className="w-3.5 h-3.5" /> Interactive Tools ({matchedTools.length})
                  </span>
                  <div className="space-y-2">
                    {matchedTools.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => handleSelect('tools', t.slug)}
                        className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div>
                          <div className="font-sans-display font-bold text-sm text-[#0F1115]">
                            {t.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                            {t.shortDescription}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showArticles && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#1E3A5F] font-semibold flex items-center gap-1.5 mb-2">
                    <BookOpen className="w-3.5 h-3.5" /> Fabric Guides ({matchedArticles.length})
                  </span>
                  <div className="space-y-2">
                    {matchedArticles.map((a) => (
                      <div
                        key={a.id}
                        onClick={() => handleSelect('article', a.slug)}
                        className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div>
                          <div className="font-sans-display font-bold text-sm text-[#0F1115]">
                            {a.title}
                          </div>
                          <div className="text-xs text-slate-500">
                            {a.category} · {a.readTime}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showFabrics && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#1E3A5F] font-semibold flex items-center gap-1.5 mb-2">
                    <Layers className="w-3.5 h-3.5" /> Fabric Types ({matchedFabrics.length})
                  </span>
                  <div className="space-y-2">
                    {matchedFabrics.map((f) => (
                      <div
                        key={f.id}
                        onClick={() => handleSelect('fabric', f.slug)}
                        className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div>
                          <div className="font-sans-display font-bold text-sm text-[#0F1115]">
                            {f.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {f.fiberComposition} · {f.weightGsm.split('(')[0]}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showComparisons && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#1E3A5F] font-semibold flex items-center gap-1.5 mb-2">
                    <Scale className="w-3.5 h-3.5" /> Comparisons ({matchedComparisons.length})
                  </span>
                  <div className="space-y-2">
                    {matchedComparisons.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => handleSelect('comparison', c.slug)}
                        className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div>
                          <div className="font-sans-display font-bold text-sm text-[#0F1115]">
                            {c.title}
                          </div>
                          <div className="text-xs text-slate-500">
                            {c.fabricA.name} vs. {c.fabricB.name}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showGlossary && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#1E3A5F] font-semibold flex items-center gap-1.5 mb-2">
                    <BookA className="w-3.5 h-3.5" /> Glossary Terms ({matchedGlossary.length})
                  </span>
                  <div className="space-y-2">
                    {matchedGlossary.map((g, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleSelect('glossary')}
                        className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div>
                          <div className="font-sans-display font-bold text-sm text-[#0F1115]">
                            {g.term}{' '}
                            <span className="font-normal text-xs text-slate-400">
                              ({g.category})
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 line-clamp-1">{g.definition}</div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Shortcut Footer */}
        <div className="px-5 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>
            Shortcut: <strong>⌘K</strong> or <strong>Ctrl+K</strong>
          </span>
          <span>
            Press <strong>ESC</strong> to close
          </span>
        </div>
      </div>
    </div>
  );
};
