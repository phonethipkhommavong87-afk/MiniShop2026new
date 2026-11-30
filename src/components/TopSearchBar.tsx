import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  Camera,
  X,
  ArrowRight,
  Package,
  Clock,
  Sparkles,
} from 'lucide-react';
import { AppLanguage, Product } from '../types/shop';
import {
  TRANSLATIONS,
  getLocalizedCategoryLabel,
  getLocalizedProductName,
} from '../i18n/translations';
import { RedDiscountBadge } from './RedDiscountBadge';
import { getProductStoreMeta } from '../data/storeReviews';
import { useCurrency } from '../context/CurrencyContext';

const SEARCH_HISTORY_KEY = 'minishop_search_history_v1';
const MAX_HISTORY_ITEMS = 10;

// Popular phrase completions for instant inline ghost auto-complete
const AUTOCOMPLETE_PHRASES: string[] = [
  'ເສື້ອຜ້າ ເສື້ອແຟຊັ່ນ',
  'ເສື້ອຢືດໂອເວີໄຊສ໌ ຜ້າຄອດຕອນ',
  'ເສື້ອເຊີດ ໃສ່ເຮັດວຽກ ລຳລອງ',
  'ໂສ້ງຢີນສ໌ ໂສ້ງແຟຊັ່ນ',
  'ເກີບຜ້າໃບ ເກີບແລ່ນ',
  'ກະເປົາສະພາຍ ກະເປົາເດີນທາງ',
  'iPhone 16 Pro Max ໄທເທນຽມ',
  'iPhone 15 Plus ລຸ້ນໃໝ່',
  'Samsung Galaxy S25 Ultra',
  'ໂທລະພາບ Smart TV 4K QLED',
  'ຄອມພິວເຕີ ໂນດບຸກ MacBook',
  'ໂນດບຸກເກມມິ່ງ RTX',
  'ໂມງອັດສະລິຍະ Smart Watch',
  'ຫູຟັງໄຮ້ສາຍ AirPods Pro',
  'ໝໍ້ທອດໄຮ້ນ້ຳມັນ ອັດສະລິຍະ',
  'ເຄື່ອງຊົງກາເຟ ເອສເປຣສໂຊ',
  'ເຄື່ອງດູດຝຸ່ນໄຮ້ສາຍ Dyson',
  'ຕູ້ເຢັນ ເຄື່ອງຊັກຜ້າ ເຄື່ອງໃຊ້ໄຟຟ້າ',
  'ຈອກເກັບຄວາມເຢັນ ສະແຕນເລດ',
  'ຊຸດເຄື່ອງນອນ ຜ້າຫົ່ມ ໝອນ',
];

function readSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, MAX_HISTORY_ITEMS);
    }
    return [];
  } catch {
    return [];
  }
}

function saveSearchHistory(list: string[]) {
  try {
    localStorage.setItem(
      SEARCH_HISTORY_KEY,
      JSON.stringify(list.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // ignore storage quota
  }
}

interface TopSearchBarProps {
  products: Product[];
  language: AppLanguage;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSubmitSearch: (overrideQuery?: string) => void;
  onSelectProduct: (product: Product) => void;
  onOpenImageScan: () => void;
}

export const TopSearchBar: React.FC<TopSearchBarProps> = ({
  products,
  language,
  searchQuery,
  onSearchChange,
  onSubmitSearch,
  onSelectProduct,
  onOpenImageScan,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [history, setHistory] = useState<string[]>(() => readSearchHistory());
  const containerRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[language];
  const { formatPrice } = useCurrency();

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const recordHistory = (term: string) => {
    const cleaned = term.trim();
    if (!cleaned) return;
    setHistory((prev) => {
      const deduped = prev.filter(
        (item) => item.toLowerCase() !== cleaned.toLowerCase()
      );
      // FIFO cap at 10 items (newest first, drops oldest beyond 10)
      const next = [cleaned, ...deduped].slice(0, MAX_HISTORY_ITEMS);
      saveSearchHistory(next);
      return next;
    });
  };

  const removeHistoryItem = (term: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item !== term);
      saveSearchHistory(next);
      return next;
    });
  };

  // Compute inline ghost suggestion matching prefix of user's typed text
  const inlineSuggestion = useMemo(() => {
    const raw = searchQuery;
    const trimmedLower = raw.trimStart().toLowerCase();
    if (!trimmedLower) return '';

    // 1. Check curated phrases first (e.g. "เสื้อ" -> "เสื้อผ้า เสื้อแฟชั่น")
    const phraseHit = AUTOCOMPLETE_PHRASES.find(
      (phrase) =>
        phrase.toLowerCase().startsWith(trimmedLower) &&
        phrase.length > raw.length
    );
    if (phraseHit) {
      return raw + phraseHit.slice(raw.length);
    }

    // 2. Check product localized names
    for (const p of products) {
      const candidates = [
        getLocalizedProductName(p, language),
        p.nameTh,
        p.nameEn,
        p.name,
      ].filter((s): s is string => Boolean(s));
      const hit = candidates.find(
        (c) => c.toLowerCase().startsWith(trimmedLower) && c.length > raw.length
      );
      if (hit) {
        return raw + hit.slice(raw.length);
      }
    }

    return '';
  }, [searchQuery, products, language]);

  const ghostRemainder =
    inlineSuggestion && inlineSuggestion.length > searchQuery.length
      ? inlineSuggestion.slice(searchQuery.length)
      : '';

  const quickMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => {
        const meta = getProductStoreMeta(p, language);
        return (
          p.name.toLowerCase().includes(q) ||
          p.nameEn.toLowerCase().includes(q) ||
          (p.nameTh && p.nameTh.toLowerCase().includes(q)) ||
          (p.nameZh && p.nameZh.toLowerCase().includes(q)) ||
          meta.storeName.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.promotion.toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [products, searchQuery, language]);

  const executeSearch = (term?: string) => {
    const chosen = (term ?? (ghostRemainder ? inlineSuggestion : searchQuery)).trim();
    if (chosen) {
      onSearchChange(chosen);
      recordHistory(chosen);
    }
    setIsFocused(false);
    onSubmitSearch(chosen);
  };

  const showDropdown =
    isFocused && (searchQuery.trim().length > 0 || history.length > 0);

  return (
    <div className="w-full bg-white/95 border-b border-sky-100 relative z-20">
      <div
        ref={containerRef}
        className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 py-2.5 relative"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            executeSearch();
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />

            {/* Inline Ghost Auto-Complete Overlay inside Input */}
            {ghostRemainder && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-10 pl-10 pr-9 flex items-center text-xs sm:text-sm overflow-hidden whitespace-pre rounded-xl"
              >
                <span className="invisible">{searchQuery}</span>
                <span className="text-slate-400/90 truncate">{ghostRemainder}</span>
              </div>
            )}

            <input
              type="text"
              value={searchQuery}
              onFocus={() => setIsFocused(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setIsFocused(true);
              }}
              onKeyDown={(e) => {
                if ((e.key === 'Tab' || e.key === 'ArrowRight') && ghostRemainder) {
                  e.preventDefault();
                  onSearchChange(inlineSuggestion);
                }
              }}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchBtn}
              className="relative w-full h-10 pl-10 pr-9 text-xs sm:text-sm bg-[#F6FBFE]/75 border border-sky-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white/70 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg z-10"
                aria-label="Clear"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="hidden sm:inline-flex h-10 items-center gap-1.5 px-4 text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-cyan-500 hover:from-sky-700 hover:to-cyan-600 rounded-xl shadow-xs transition-all whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span>{t.searchBtn}</span>
          </button>

          <button
            type="button"
            onClick={onOpenImageScan}
            className="h-10 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-[#0E7490] bg-[#ECFEFF] hover:bg-[#CFFAFE] border border-[#A5F3FC] rounded-xl transition-colors whitespace-nowrap shrink-0"
            aria-label={t.scanBtn}
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>{t.scanBtn}</span>
          </button>
        </form>

        {showDropdown && (
          <div className="absolute left-4 right-4 sm:left-6 sm:right-6 top-full mt-1.5 bg-white border border-sky-200 rounded-2xl shadow-xl overflow-hidden z-40">
            {/* Inline Auto-Complete Quick Accept Bar */}
            {ghostRemainder && (
              <button
                type="button"
                onClick={() => executeSearch(inlineSuggestion)}
                className="w-full px-3.5 py-2.5 bg-sky-50/90 hover:bg-sky-100/80 border-b border-sky-100 flex items-center justify-between gap-2 text-left transition-colors"
              >
                <span className="inline-flex items-center gap-2 text-xs sm:text-sm min-w-0">
                  <Sparkles className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span className="font-bold text-slate-900">{searchQuery}</span>
                  <span className="text-sky-700 font-semibold truncate">
                    {ghostRemainder}
                  </span>
                </span>
                <span className="text-[11px] font-bold text-sky-700 shrink-0">
                  ຄົ້ນຫາຄຳແນະນຳ
                </span>
              </button>
            )}

            {/* Search History (Max 10 items, FIFO oldest removed, individual delete) */}
            {searchQuery.trim().length === 0 && history.length > 0 && (
              <div className="p-3 space-y-2">
                <div className="flex items-center justify-between px-1">
                  <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-sky-500" />
                    <span>
                      ປະຫວັດການຄົ້ນຫາຫຼ້າສຸດ ({history.length}/{MAX_HISTORY_ITEMS})
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {history.map((term) => (
                    <div
                      key={term}
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-50/80 hover:bg-sky-100/80 border border-sky-100 pl-3 pr-1.5 py-1.5 text-xs text-slate-800 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => executeSearch(term)}
                        className="font-medium hover:text-sky-700 truncate max-w-[180px]"
                      >
                        {term}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeHistoryItem(term);
                        }}
                        aria-label={`ລຶບປະຫວັດ ${term}`}
                        className="p-0.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-white transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Live Product Matches */}
            {searchQuery.trim().length > 0 &&
              (quickMatches.length === 0 ? (
                <div className="p-4 text-center space-y-2">
                  <p className="text-xs sm:text-sm text-slate-600">
                    {t.noSearchMatch} "{searchQuery}"
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsFocused(false);
                      onOpenImageScan();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{t.tryImageScan}</span>
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-sky-50">
                  {quickMatches.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => {
                        recordHistory(searchQuery);
                        setIsFocused(false);
                        onSelectProduct(product);
                      }}
                      className="w-full p-3 flex items-center justify-between gap-3 text-left hover:bg-sky-50/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-[#EEF2F6] overflow-hidden shrink-0">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={getLocalizedProductName(product, language)}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <Package className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                            {getLocalizedProductName(product, language)}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {getProductStoreMeta(product, language).storeName} ·{' '}
                            {getLocalizedCategoryLabel(product.category, language)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <RedDiscountBadge discountPercent={product.discountPercent} />
                        <span className="font-mono-tabular text-xs sm:text-sm font-bold text-[#0891B2]">
                          {formatPrice(product.price)}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => executeSearch(searchQuery)}
                    className="w-full py-2.5 px-4 text-xs font-semibold text-sky-700 bg-[#F6FBFE] hover:bg-sky-50 text-center transition-colors"
                  >
                    {t.seeAllSearchResults}
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};
