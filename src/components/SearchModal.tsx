import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Layers, BookOpen, Scale, BookA, ArrowRight, ShoppingBag } from 'lucide-react';
import { FABRICS } from '../data/fabrics';
import { ARTICLES } from '../data/articles';
import { FABRIC_COMPARISONS } from '../data/comparisons';
import { GLOSSARY_TERMS } from '../data/glossary';
import { FABRIC_TOOLS } from '../data/tools';
import { Product } from '../types';
import { CATEGORY_LABELS, calculateDiscountPercent, formatCurrencyPrice } from '../utils/storeHelpers';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: string, idOrSlug?: string) => void;
  products?: Product[];
}

type SearchFilterCategory = 'All' | 'Products' | 'Tools' | 'Articles' | 'Fabrics' | 'Comparisons' | 'Glossary';

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  products = [],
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
            p.collectionTag.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.fabricNote.toLowerCase().includes(q)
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

  const matchedArticles = q
    ? ARTICLES.filter(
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
    'Linen Shirt',
    'Cotton Dress',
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
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#FAF8F5] border border-[#E6E0D7] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-4 sm:p-5 border-b border-[#E6E0D7] flex items-center gap-3 bg-white">
          <Search className="w-5 h-5 text-[#8C8478] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search outfits, categories, GSM tools, fabric profiles..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full text-sm sm:text-base bg-transparent focus:outline-hidden text-[#1C1C1C] placeholder-[#8C8478]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-[#8C8478] hover:text-[#1C1C1C] px-2 py-1 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#8C8478] hover:text-[#1C1C1C] rounded-md cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Autocomplete Suggestions Strip */}
        {suggestedKeywords.length > 0 && (
          <div className="px-4 py-2 bg-[#F9F6F0] border-b border-[#EAE3D6] flex items-center gap-2 text-xs">
            <span className="text-[11px] uppercase text-[#9E472A] font-semibold shrink-0">
              Suggestions:
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {suggestedKeywords.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setQuery(k)}
                  className="px-2.5 py-0.5 bg-white border border-[#DDD5C7] rounded text-xs text-[#4A453E] hover:border-[#9E472A] hover:text-[#9E472A] whitespace-nowrap cursor-pointer"
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Filter Controls */}
        <div className="px-4 py-2 bg-[#F5EFE6] border-b border-[#E8E2D8] flex items-center gap-1.5 overflow-x-auto text-xs">
          {(['All', 'Products', 'Tools', 'Articles', 'Fabrics', 'Comparisons', 'Glossary'] as SearchFilterCategory[]).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-[#1C1C1C] text-white'
                    : 'bg-white text-[#4A453E] border border-[#DDD5C7] hover:bg-[#FAF8F5]'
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
            <div className="text-center py-6 text-[#7A7265] space-y-4">
              <p className="font-serif-heading text-lg font-bold text-[#1C1C1C]">
                Search Store &amp; Textile Library
              </p>
              <p className="text-xs max-w-md mx-auto">
                Search live outfits across Men&apos;s, Women&apos;s, and Children&apos;s collections alongside 12 calculators, 69+ articles, and 38 fabric profiles.
              </p>

              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSelect('men')}
                  className="px-3 py-1.5 bg-[#1C1C1C] text-white rounded text-xs font-semibold cursor-pointer"
                >
                  Browse Men
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('women')}
                  className="px-3 py-1.5 bg-[#1C1C1C] text-white rounded text-xs font-semibold cursor-pointer"
                >
                  Browse Women
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('children')}
                  className="px-3 py-1.5 bg-[#1C1C1C] text-white rounded text-xs font-semibold cursor-pointer"
                >
                  Browse Children
                </button>
              </div>

              <div className="pt-2">
                <span className="text-[11px] uppercase tracking-wider text-[#9E472A] font-semibold block mb-2">
                  Popular Guides &amp; Tools
                </span>
                <div className="flex flex-wrap justify-center gap-1.5 text-xs">
                  <button type="button" onClick={() => handleQuickSearch('GSM Calculator', 'Tools')} className="px-2.5 py-1 bg-white border border-[#DDD5C7] rounded hover:border-[#1C1C1C] cursor-pointer">
                    GSM Calculator
                  </button>
                  <button type="button" onClick={() => handleQuickSearch('Cotton GSM', 'Articles')} className="px-2.5 py-1 bg-white border border-[#DDD5C7] rounded hover:border-[#1C1C1C] cursor-pointer">
                    Cotton GSM
                  </button>
                  <button type="button" onClick={() => handleQuickSearch('Shrinkage', 'Tools')} className="px-2.5 py-1 bg-white border border-[#DDD5C7] rounded hover:border-[#1C1C1C] cursor-pointer">
                    Shrinkage Calculator
                  </button>
                  <button type="button" onClick={() => handleQuickSearch('Lawn', 'Fabrics')} className="px-2.5 py-1 bg-white border border-[#DDD5C7] rounded hover:border-[#1C1C1C] cursor-pointer">
                    Pakistani Lawn
                  </button>
                </div>
              </div>
            </div>
          ) : totalMatches === 0 ? (
            <div className="text-center py-8 text-[#7A7265]">
              <p className="font-serif-heading text-base font-bold text-[#1C1C1C]">
                No matches found for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs mt-1">Try another keyword or switch category filters.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Storefront Products */}
              {showProducts && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#9E472A] font-semibold flex items-center gap-1.5 mb-2">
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
                          className="p-3 bg-white hover:bg-[#F5F0E8] border border-[#E6E0D7] rounded-lg cursor-pointer flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {p.primaryImage && (
                              <img
                                src={p.primaryImage}
                                alt={p.name}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded object-cover border border-[#E6E0D7] shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <div className="font-serif-heading font-bold text-sm text-[#1C1C1C] truncate">
                                {p.name}
                              </div>
                              <div className="text-xs text-[#6B655C] font-tabular flex items-center gap-2">
                                <span>{CATEGORY_LABELS[p.category]}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-[#1C1C1C]">
                                  {formatCurrencyPrice(activePrice, p.currency)}
                                </span>
                                {discount > 0 && (
                                  <span className="text-[#9E472A] font-semibold">{discount}% OFF</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#8C8478] shrink-0" />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tools & Calculators */}
              {showTools && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#9E472A] font-semibold flex items-center gap-1.5 mb-2">
                    <Scale className="w-3.5 h-3.5" /> Interactive Tools ({matchedTools.length})
                  </span>
                  <div className="space-y-2">
                    {matchedTools.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => handleSelect('tools', t.slug)}
                        className="p-3 bg-white hover:bg-[#F5F0E8] border border-[#E6E0D7] rounded-lg cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div>
                          <div className="font-serif-heading font-bold text-sm text-[#1C1C1C]">
                            {t.title}
                          </div>
                          <div className="text-xs text-[#7A7265] mt-0.5 line-clamp-1">
                            {t.shortDescription}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#8C8478] shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Articles & Guides */}
              {showArticles && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#9E472A] font-semibold flex items-center gap-1.5 mb-2">
                    <BookOpen className="w-3.5 h-3.5" /> Educational Guides ({matchedArticles.length})
                  </span>
                  <div className="space-y-2">
                    {matchedArticles.map((a) => (
                      <div
                        key={a.id}
                        onClick={() => handleSelect('article', a.slug)}
                        className="p-3 bg-white hover:bg-[#F5F0E8] border border-[#E6E0D7] rounded-lg cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div>
                          <div className="font-serif-heading font-bold text-sm text-[#1C1C1C]">
                            {a.title}
                          </div>
                          <div className="text-xs text-[#7A7265]">
                            {a.category} · {a.readTime}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#8C8478] shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Fabrics */}
              {showFabrics && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#9E472A] font-semibold flex items-center gap-1.5 mb-2">
                    <Layers className="w-3.5 h-3.5" /> Fabric Types ({matchedFabrics.length})
                  </span>
                  <div className="space-y-2">
                    {matchedFabrics.map((f) => (
                      <div
                        key={f.id}
                        onClick={() => handleSelect('fabric', f.slug)}
                        className="p-3 bg-white hover:bg-[#F5F0E8] border border-[#E6E0D7] rounded-lg cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div>
                          <div className="font-serif-heading font-bold text-sm text-[#1C1C1C]">
                            {f.name}
                          </div>
                          <div className="text-xs text-[#7A7265]">
                            {f.fiberComposition} · {f.weightGsm.split('(')[0]}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#8C8478] shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Comparisons */}
              {showComparisons && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#9E472A] font-semibold flex items-center gap-1.5 mb-2">
                    <Scale className="w-3.5 h-3.5" /> Comparisons ({matchedComparisons.length})
                  </span>
                  <div className="space-y-2">
                    {matchedComparisons.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => handleSelect('comparison', c.slug)}
                        className="p-3 bg-white hover:bg-[#F5F0E8] border border-[#E6E0D7] rounded-lg cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div>
                          <div className="font-serif-heading font-bold text-sm text-[#1C1C1C]">
                            {c.title}
                          </div>
                          <div className="text-xs text-[#7A7265]">
                            {c.fabricA.name} vs. {c.fabricB.name}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#8C8478] shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Glossary */}
              {showGlossary && (
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#9E472A] font-semibold flex items-center gap-1.5 mb-2">
                    <BookA className="w-3.5 h-3.5" /> Glossary Terms ({matchedGlossary.length})
                  </span>
                  <div className="space-y-2">
                    {matchedGlossary.map((g, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleSelect('glossary')}
                        className="p-3 bg-white hover:bg-[#F5F0E8] border border-[#E6E0D7] rounded-lg cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div>
                          <div className="font-serif-heading font-bold text-sm text-[#1C1C1C]">
                            {g.term}{' '}
                            <span className="font-normal text-xs text-[#8C8478]">
                              ({g.category})
                            </span>
                          </div>
                          <div className="text-xs text-[#5C5549] line-clamp-1">{g.definition}</div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#8C8478] shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Shortcut Footer */}
        <div className="px-5 py-3 bg-[#F0EAE0] border-t border-[#E6E0D7] flex items-center justify-between text-xs text-[#7A7265]">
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
