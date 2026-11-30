import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Minus,
  Plus,
  ShoppingCart,
  CreditCard,
  Check,
  Ruler,
  Star,
  MessageSquare,
  MessageCircle,
  CheckCircle2,
  Send,
  Tag,
  Video,
  Sparkles,
} from 'lucide-react';
import {
  AppLanguage,
  Product,
  ProductSize,
  ProductVariant,
  StoreProfile,
} from '../types/shop';
import { getDefaultSizesForCategory } from '../data/products';
import {
  TRANSLATIONS,
  getLocalizedCategoryLabel,
  getLocalizedColorLabel,
  getLocalizedProductName,
} from '../i18n/translations';
import { ProductVisualPreview } from './ProductVisualPreview';
import { ProductReviewVideoPlayer } from './ProductReviewVideoPlayer';
import { StoreLogoAvatar } from './StoreLogoAvatar';
import { RedDiscountBadge } from './RedDiscountBadge';
import { PageNavBar } from './PageNavBar';
import { ProductMediaBox } from './ProductMediaBox';
import { getProductStoreMeta, ProductReview } from '../data/storeReviews';
import {
  getShippingFeeForSize,
  getShippingSizeTier,
  SYSTEM_FEE_PER_ITEM,
} from '../data/pricing';
import { useCurrency } from '../context/CurrencyContext';

interface ProductDetailModalProps {
  product: Product | null;
  allProducts: Product[];
  stores?: StoreProfile[];
  language: AppLanguage;
  currentCustomerName?: string;
  onClose: () => void;
  onGoHome: () => void;
  onSelectProduct: (product: Product) => void;
  onOpenStoreChat?: (store: StoreProfile, product: Product) => void;
  onAddToCart: (
    product: Product,
    variant: ProductVariant,
    quantity: number,
    selectedSize?: ProductSize,
    sourceRect?: DOMRect,
    selectedBrand?: string
  ) => void;
  onBuyNow: (
    product: Product,
    variant: ProductVariant,
    quantity: number,
    selectedSize?: ProductSize,
    selectedBrand?: string
  ) => void;
  onProductReviewPosted?: (
    product: Product,
    rating: number,
    comment: string
  ) => void;
}

const CUSTOM_REVIEWS_KEY = 'minishop_user_reviews_v1';

function readCustomReviews(): Record<string, ProductReview[]> {
  try {
    const raw = localStorage.getItem(CUSTOM_REVIEWS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ProductReview[]>) : {};
  } catch {
    return {};
  }
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  allProducts,
  stores,
  language,
  currentCustomerName,
  onClose,
  onGoHome,
  onSelectProduct,
  onOpenStoreChat,
  onAddToCart,
  onBuyNow,
  onProductReviewPosted,
}) => {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedSizeId, setSelectedSizeId] = useState<string>('');
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [activePhotoUrl, setActivePhotoUrl] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [historyStack, setHistoryStack] = useState<Product[]>([]);
  const [similarCount, setSimilarCount] = useState<number>(8);
  const [userReviewsMap, setUserReviewsMap] = useState<
    Record<string, ProductReview[]>
  >(() => readCustomReviews());
  const [newReviewStars, setNewReviewStars] = useState<number>(0);
  const [newReviewComment, setNewReviewComment] = useState<string>('');

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const t = TRANSLATIONS[language];
  const { formatPrice } = useCurrency();

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id || '');
      const sizes = product.sizes?.length
        ? product.sizes
        : getDefaultSizesForCategory(product.category);
      setSelectedSizeId(sizes[1]?.id || sizes[0]?.id || '');
      setSelectedBrand(product.brandOptions?.[0] || '');
      setActivePhotoUrl(product.image);
      setQuantity(1);
      setSimilarCount(8);
      setNewReviewStars(0);
      setNewReviewComment('');
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      setHistoryStack([]);
    }
  }, [product]);

  // Infinite scroll sentinel to load more similar products continuously
  useEffect(() => {
    if (!product) return;
    const sentinel = sentinelRef.current;
    const root = scrollContainerRef.current;
    if (!sentinel || !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSimilarCount((prev) => prev + 8);
        }
      },
      { root, rootMargin: '220px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [product, similarCount]);

  const storeMeta = useMemo(
    () => (product ? getProductStoreMeta(product, language, stores) : null),
    [product, language, stores]
  );

  // Ordered similar products pool (same category first, then other products)
  const similarPool = useMemo(() => {
    if (!product) return [];
    const sameCategory = allProducts.filter(
      (p) => p.id !== product.id && p.category === product.category
    );
    const others = allProducts.filter(
      (p) => p.id !== product.id && p.category !== product.category
    );
    return [...sameCategory, ...others];
  }, [product, allProducts]);

  // Produce endless stream for infinite scroll
  const infiniteSimilarList = useMemo(() => {
    if (similarPool.length === 0) return [];
    const result: Array<{ product: Product; renderKey: string }> = [];
    for (let i = 0; i < similarCount; i++) {
      const p = similarPool[i % similarPool.length];
      result.push({ product: p, renderKey: `${p.id}-sim-${i}` });
    }
    return result;
  }, [similarPool, similarCount]);

  if (!product || !storeMeta) return null;

  const sizes = product.sizes?.length
    ? product.sizes
    : getDefaultSizesForCategory(product.category);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ||
    product.variants[0];
  const activeSize = sizes.find((s) => s.id === selectedSizeId) || sizes[0];
  const brands = product.brandOptions || [];

  const isOutOfStock = product.stock <= 0;
  const maxQty = Math.max(1, product.stock);
  const unitPrice = product.price + (activeSize?.priceDelta || 0);
  const unitOriginalPrice =
    product.originalPrice && product.originalPrice > product.price
      ? product.originalPrice + (activeSize?.priceDelta || 0)
      : undefined;

  const itemSubtotal = unitPrice * quantity;
  const systemFee = SYSTEM_FEE_PER_ITEM * quantity;
  const sizeTier = getShippingSizeTier(activeSize);
  const shippingFee = getShippingFeeForSize(activeSize) * quantity;
  const estimatedGrandTotal = itemSubtotal + systemFee + shippingFee;

  const displayName = getLocalizedProductName(product, language);
  const displayCategory = getLocalizedCategoryLabel(product.category, language);
  const displayColor = getLocalizedColorLabel(activeVariant, language);

  const customProductReviews = userReviewsMap[product.id] || [];
  const allReviews = [...customProductReviews, ...storeMeta.reviews];
  const totalReviewCount = storeMeta.reviewCount + customProductReviews.length;

  const handleBackOneStep = () => {
    if (historyStack.length > 0) {
      const prevProduct = historyStack[historyStack.length - 1];
      setHistoryStack((prev) => prev.slice(0, -1));
      onSelectProduct(prevProduct);
    } else {
      onClose();
    }
  };

  const handleGoHomeAll = () => {
    setHistoryStack([]);
    onClose();
    onGoHome();
  };

  const handleOpenSimilar = (nextProduct: Product) => {
    setHistoryStack((prev) => [...prev, product]);
    onSelectProduct(nextProduct);
  };

  const handlePostReview = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newReviewComment.trim();
    if (newReviewStars === 0 && !trimmed) return;

    const entry: ProductReview = {
      id: `user-rev-${Date.now()}`,
      reviewerName: currentCustomerName || 'Customer',
      rating: newReviewStars,
      dateLabel:
        language === 'th'
          ? 'เมื่อสักครู่'
          : language === 'lo'
          ? 'ຫາກໍ່ຣີວິວ'
          : language === 'zh'
          ? '刚刚'
          : 'Just now',
      variantBought: `${displayColor}${activeSize ? ` · ${activeSize.label}` : ''}${
        selectedBrand ? ` · ${selectedBrand}` : ''
      }`,
      comment: trimmed,
      verified: true,
    };

    const nextMap = {
      ...userReviewsMap,
      [product.id]: [entry, ...(userReviewsMap[product.id] || [])],
    };
    setUserReviewsMap(nextMap);
    try {
      localStorage.setItem(CUSTOM_REVIEWS_KEY, JSON.stringify(nextMap));
    } catch {
      // ignore storage quota errors
    }
    onProductReviewPosted?.(product, newReviewStars, trimmed);
    setNewReviewComment('');
    setNewReviewStars(0);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C4A6E]/40 backdrop-blur-xs p-2.5 sm:p-4 touch-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl xl:max-w-6xl bg-white border border-sky-100 rounded-3xl shadow-2xl overflow-hidden max-h-[94vh] flex flex-col touch-auto"
      >
        {/* Top Navigation Bar with BOTH Back 1 Step & Go Home */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-sky-100 bg-gradient-to-r from-sky-50/70 via-white to-cyan-50/40 shrink-0">
          <div className="text-xs text-slate-500 flex items-center gap-2 min-w-0">
            <span className="font-semibold text-sky-900 truncate">
              {displayCategory}
            </span>
            <span aria-hidden="true">/</span>
            <span className="font-mono-tabular text-sky-700 shrink-0">
              {product.sku}
            </span>
          </div>
          <PageNavBar
            compact
            language={language}
            onBack={handleBackOneStep}
            onGoHome={handleGoHomeAll}
          />
        </div>

        {/* Scrollable Content */}
        <div
          ref={scrollContainerRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.scrollHeight - el.scrollTop - el.clientHeight < 360) {
              setSimilarCount((prev) => prev + 8);
            }
          }}
          className="flex-1 overflow-y-auto overscroll-contain"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Media Preview + Side-by-Side AI Product Review Video */}
            <div className="lg:col-span-6 bg-gradient-to-b from-[#EFF8FE] to-[#F7FBFF] p-4 sm:p-6 flex flex-col gap-3.5 border-b lg:border-b-0 lg:border-r border-sky-100">
              <div
                className={
                  product.reviewVideo
                    ? 'grid grid-cols-1 sm:grid-cols-2 gap-3 items-start'
                    : 'w-full'
                }
              >
                {/* Product Main Photo */}
                <div className="relative w-full">
                  <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5 flex-wrap">
                    {product.discountPercent && product.discountPercent > 0 && (
                      <RedDiscountBadge
                        discountPercent={product.discountPercent}
                        size="md"
                      />
                    )}
                    {product.isBuyOneGetOne && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-rose-600 to-orange-500 text-white px-2.5 py-1 text-xs font-bold shadow-xs">
                        {t.bogoBadge}
                      </span>
                    )}
                  </div>

                  <ProductVisualPreview
                    image={activePhotoUrl || product.image}
                    alt={displayName}
                    variant={activeVariant}
                    selectedSize={activeSize}
                    isBuyOneGetOne={product.isBuyOneGetOne}
                    language={language}
                    className="w-full aspect-[4/3]"
                  />
                </div>

                {/* AI Product Review Video beside Product Image */}
                {product.reviewVideo && (
                  <div className="space-y-1.5">
                    <ProductReviewVideoPlayer
                      video={product.reviewVideo}
                      productImage={activePhotoUrl || product.image}
                      productName={displayName}
                    />
                    <p className="text-[10px] text-sky-800 font-semibold flex items-center gap-1 px-1">
                      <Video className="w-3 h-3 text-sky-600 shrink-0" />
                      <span className="truncate">{product.reviewVideo.title}</span>
                    </p>
                  </div>
                )}
              </div>

              {product.extraImages && product.extraImages.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto w-full justify-center">
                  {[product.image, ...product.extraImages].map((imgUrl, idx) => {
                    const isSelected = (activePhotoUrl || product.image) === imgUrl;
                    return (
                      <button
                        key={`pdp-thumb-${idx}`}
                        type="button"
                        onClick={() => setActivePhotoUrl(imgUrl)}
                        className={`w-12 h-12 rounded-xl border-2 bg-white p-1 overflow-hidden shrink-0 transition-colors ${
                          isSelected
                            ? 'border-sky-600'
                            : 'border-sky-100 hover:border-sky-300'
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt={`${displayName} ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="text-[11px] text-slate-500 text-center">
                {t.tapPreviewHint}
              </p>
            </div>

            {/* Right Details & Buy Actions */}
            <div className="lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                {/* Store Header with Unique Realistic Logo */}
                <div className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-sky-50/90 to-cyan-50/50 border border-sky-100 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <StoreLogoAvatar store={storeMeta.store} size="md" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold text-sky-700 leading-none">
                          {t.storeLabel}
                        </p>
                        <p className="text-xs sm:text-sm font-bold text-slate-900 truncate mt-0.5">
                          {storeMeta.storeName}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap shrink-0">
                      {storeMeta.store.city[language]}
                    </span>
                  </div>
                  {storeMeta.store.promotion?.title && (
                    <p className="text-[11px] font-semibold text-rose-700 flex flex-wrap items-center gap-1.5 pt-1 border-t border-sky-100">
                      <span>{storeMeta.store.promotion.title}</span>
                      {(storeMeta.store.promotion.startDate ||
                        storeMeta.store.promotion.endDate) && (
                        <span className="text-slate-500 font-normal font-mono-tabular">
                          ({storeMeta.store.promotion.startDate || '...'} –{' '}
                          {storeMeta.store.promotion.endDate || '...'})
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div>
                  <h2
                    id="pdp-title"
                    className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug"
                  >
                    {displayName}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2.5 mt-2 text-xs">
                    <div className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-bold text-amber-800 font-mono-tabular">
                        {storeMeta.rating.toFixed(1)}
                      </span>
                      <span className="text-amber-700/80 font-mono-tabular">
                        ({totalReviewCount} {t.reviewsUnit})
                      </span>
                    </div>

                    <span className="text-slate-600 font-semibold font-mono-tabular">
                      {t.soldCountPrefix}{' '}
                      {storeMeta.soldCount.toLocaleString('en-US')}
                    </span>

                    <span className="text-slate-300">·</span>

                    <span className="text-sky-700 font-medium">
                      {isOutOfStock
                        ? t.outOfStock
                        : `${t.inStockPrefix} ${product.stock}`}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className="font-mono-tabular text-2xl font-bold text-sky-700">
                      {formatPrice(unitPrice)}
                    </p>
                    {unitOriginalPrice && (
                      <span className="font-mono-tabular text-sm text-slate-400 line-through">
                        {formatPrice(unitOriginalPrice)}
                      </span>
                    )}
                    <RedDiscountBadge
                      discountPercent={product.discountPercent}
                      size="md"
                    />
                  </div>

                  {product.isBuyOneGetOne ? (
                    <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 inline-block">
                      {t.bogoPromoLabel}
                    </p>
                  ) : product.promotion ? (
                    <p className="text-xs font-medium text-sky-800">
                      {t.promoLabel}: {product.promotion}
                    </p>
                  ) : null}
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {product.description}
                </p>

                <p className="text-xs text-slate-500 pt-2 border-t border-sky-50">
                  {product.specs}
                  {activeSize ? ` · ${activeSize.dimensionText}` : ''}
                </p>

                {/* Brand Selector */}
                {brands.length > 0 && (
                  <div className="pt-1">
                    <p className="text-xs font-semibold text-slate-800 mb-2 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-sky-600" />
                      <span>ເລືອກແບຣນສິນຄ້າ:</span>
                      <span className="font-bold text-sky-700">
                        {selectedBrand || brands[0]}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {brands.map((brand) => {
                        const isSelected = (selectedBrand || brands[0]) === brand;
                        return (
                          <button
                            key={brand}
                            type="button"
                            onClick={() => setSelectedBrand(brand)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                              isSelected
                                ? 'border-sky-600 bg-sky-50 text-sky-950 ring-2 ring-sky-200'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                            }`}
                          >
                            <span>{brand}</span>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-sky-600" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Color Variant Selector */}
                <div className="pt-1">
                  <p className="text-xs font-semibold text-slate-800 mb-2">
                    {t.chooseColor}:{' '}
                    <span className="font-normal text-sky-700">
                      {displayColor}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((variant) => {
                      const isSelected = variant.id === activeVariant.id;
                      const vLabel = getLocalizedColorLabel(variant, language);
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariantId(variant.id)}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                            isSelected
                              ? 'border-sky-600 bg-sky-50 text-sky-950 ring-2 ring-sky-200'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                            style={{ backgroundColor: variant.colorHex }}
                          />
                          <span>{vLabel}</span>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-sky-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Size Selector */}
                <div className="pt-1">
                  <p className="text-xs font-semibold text-slate-800 mb-2 flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5 text-sky-600" />
                    <span>{t.chooseSize}:</span>
                    <span className="font-normal text-sky-700">
                      {activeSize?.label} ({activeSize?.dimensionText})
                    </span>
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {sizes.map((size) => {
                      const isSelected = size.id === activeSize?.id;
                      return (
                        <button
                          key={size.id}
                          type="button"
                          onClick={() => setSelectedSizeId(size.id)}
                          className={`px-2.5 py-2 rounded-xl text-left border transition-all ${
                            isSelected
                              ? 'border-sky-600 bg-sky-50 text-sky-950 ring-2 ring-sky-200'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                          }`}
                        >
                          <span className="block text-xs font-bold truncate">
                            {size.label}
                          </span>
                          <span className="block text-[10px] font-mono-tabular text-slate-500 mt-0.5">
                            {size.priceDelta === 0
                              ? t.sizeMainPrice
                              : `+${formatPrice(size.priceDelta)}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quantity Stepper */}
                <div className="pt-1">
                  <p className="text-xs font-semibold text-slate-800 mb-2">
                    {t.quantityLabel}
                  </p>
                  <div className="inline-flex items-center border border-sky-200 rounded-xl bg-white">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="p-2.5 text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded-l-xl transition-colors"
                      aria-label="-"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-4 text-sm font-semibold font-mono-tabular text-slate-900">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      className="p-2.5 text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded-r-xl transition-colors"
                      aria-label="+"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Live Cost Preview */}
                <div className="rounded-2xl bg-[#F8FCFF] border border-sky-100 p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>{t.subtotalLabel}</span>
                    <span className="font-mono-tabular font-medium text-slate-900">
                      {formatPrice(itemSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {t.systemFeeLabel} ({formatPrice(SYSTEM_FEE_PER_ITEM)} ×{' '}
                      {quantity})
                    </span>
                    <span className="font-mono-tabular font-medium text-slate-900">
                      {formatPrice(systemFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {t.shippingFeeLabel} ({sizeTier})
                    </span>
                    <span className="font-mono-tabular font-medium text-slate-900">
                      {formatPrice(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-sky-950 pt-1.5 border-t border-sky-100">
                    <span>{t.grandTotalLabel}</span>
                    <span className="font-mono-tabular text-sky-700">
                      {formatPrice(estimatedGrandTotal)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-sky-100">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={(e) => {
                    onAddToCart(
                      product,
                      activeVariant,
                      quantity,
                      activeSize,
                      e.currentTarget.getBoundingClientRect(),
                      selectedBrand || brands[0]
                    );
                    onClose();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap"
                >
                  <ShoppingCart className="w-4 h-4 shrink-0" />
                  <span>{t.addToCartBtn}</span>
                </button>
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => {
                    onBuyNow(
                      product,
                      activeVariant,
                      quantity,
                      activeSize,
                      selectedBrand || brands[0]
                    );
                    onClose();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-white bg-gradient-to-r from-sky-600 to-cyan-500 hover:from-sky-700 hover:to-cyan-600 disabled:opacity-50 rounded-xl shadow-xs transition-all whitespace-nowrap"
                >
                  <CreditCard className="w-4 h-4 shrink-0" />
                  <span>
                    {t.buyNowBtn} · {formatPrice(estimatedGrandTotal)}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Customer Reviews & Feedback Comments Section */}
          <div className="border-t border-sky-100 bg-[#FAFDFF] p-5 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                    {t.reviewsSectionTitle}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {storeMeta.storeName} · {t.soldCountPrefix}{' '}
                    {storeMeta.soldCount.toLocaleString('en-US')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-white border border-amber-200 rounded-2xl px-4 py-2.5 self-start sm:self-auto">
                <span className="font-mono-tabular text-2xl font-bold text-amber-600">
                  {storeMeta.rating.toFixed(1)}
                </span>
                <div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((starIdx) => (
                      <Star
                        key={starIdx}
                        className={`w-3.5 h-3.5 ${
                          starIdx <= Math.round(storeMeta.rating)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono-tabular mt-0.5">
                    {totalReviewCount} {t.reviewsUnit} · {t.soldCountPrefix}{' '}
                    {storeMeta.soldCount.toLocaleString('en-US')}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {allReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white border border-sky-100 rounded-2xl p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-bold text-slate-900">
                        {rev.reviewerName}
                      </span>
                      {rev.verified && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{t.verifiedBuyerBadge}</span>
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {rev.dateLabel}
                    </span>
                  </div>

                  {(rev.rating > 0 || rev.variantBought) && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {rev.rating > 0 && (
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                      {rev.variantBought && (
                        <span className="text-[11px] text-slate-500">
                          {rev.variantBought}
                        </span>
                      )}
                    </div>
                  )}

                  {rev.comment && (
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {rev.comment}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Write Customer Feedback Form */}
            <form
              onSubmit={handlePostReview}
              className="bg-white border border-sky-100 rounded-2xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900">
                  {t.writeReviewTitle}
                </p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        setNewReviewStars((prev) => (prev === s ? 0 : s))
                      }
                      aria-label={`${s} stars`}
                      className="p-0.5"
                    >
                      <Star
                        className={`w-5 h-5 transition-colors ${
                          s <= newReviewStars
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 hover:text-amber-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newReviewComment}
                  onChange={(e) => setNewReviewComment(e.target.value)}
                  placeholder={t.writeReviewPlaceholder}
                  className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
                <button
                  type="submit"
                  disabled={newReviewStars === 0 && !newReviewComment.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-xl transition-colors whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.submitReviewBtn}</span>
                </button>
              </div>
            </form>

            {/* Category 5.3: Store Chat Button directly below Reviews & Comments */}
            <div className="bg-gradient-to-r from-sky-50 via-white to-cyan-50 border border-sky-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <StoreLogoAvatar store={storeMeta.store} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-sky-950 truncate">
                    ສອບຖາມຂໍ້ມູນສິນຄ້າກັບ {storeMeta.storeName}
                  </p>
                  <p className="text-xs text-slate-600">
                    ແຊັດສອບຖາມສະຕັອກ ໄຊສ໌ ສີ ຫຼື ລາຍລະອຽດເພີ່ມເຕີມໄດ້ໂດຍກົງກັບທາງຮ້ານ
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenStoreChat?.(storeMeta.store, product)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-all whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>ແຊັດກັບທາງຮ້ານ</span>
              </button>
            </div>
          </div>

          {/* Category 2.5: Infinite Scroll Similar Products below Reviews & Price */}
          <div className="border-t border-sky-100 bg-white p-5 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                    ສິນຄ້າຄ້າຍຄືກັນແນະນຳສຳລັບທ່ານ
                  </h3>
                  <p className="text-xs text-slate-500">
                    ເລື່ອນລົງເພື່ອເບິ່ງສິນຄ້າໃກ້ຄຽງເພີ່ມເຕີມໄດ້ບໍ່ຈຳກັດ
                  </p>
                </div>
              </div>

              <PageNavBar
                compact
                language={language}
                onBack={handleBackOneStep}
                onGoHome={handleGoHomeAll}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {infiniteSimilarList.map(({ product: simProd, renderKey }) => {
                const simStore = getProductStoreMeta(simProd, language, stores);
                return (
                  <button
                    key={renderKey}
                    type="button"
                    onClick={() => handleOpenSimilar(simProd)}
                    className="group text-left bg-[#FAFDFF] hover:bg-white border border-sky-100 hover:border-sky-300 rounded-2xl p-2.5 space-y-2 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-2 w-full">
                      <ProductMediaBox
                        product={simProd}
                        language={language}
                        className="aspect-square rounded-xl border border-sky-50"
                      />
                      <div className="flex items-center gap-1.5 min-w-0">
                        <StoreLogoAvatar store={simStore.store} size="xs" />
                        <span className="text-[10px] font-semibold text-sky-800 truncate">
                          {simStore.storeName}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900 group-hover:text-sky-700 line-clamp-2 leading-snug">
                        {getLocalizedProductName(simProd, language)}
                      </p>
                    </div>
                    <div className="pt-1 flex items-center justify-between gap-1">
                      <span className="font-mono-tabular text-xs sm:text-sm font-bold text-[#0891B2]">
                        {formatPrice(simProd.price)}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-600">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {simStore.rating.toFixed(1)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Infinite scroll sentinel */}
            <div
              ref={sentinelRef}
              className="py-4 text-center flex flex-col items-center gap-2"
            >
              <span className="text-xs font-semibold text-sky-600">
                ກຳລັງໂຫຼດສິນຄ້າຄ້າຍຄືກັນເພີ່ມເຕີມ...
              </span>
              <PageNavBar
                compact
                language={language}
                onBack={handleBackOneStep}
                onGoHome={handleGoHomeAll}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
