import React, { useState } from 'react';
import { Package, ZoomIn } from 'lucide-react';
import { AppLanguage, Product } from '../types/shop';
import { TRANSLATIONS, getLocalizedProductName } from '../i18n/translations';
import { RedDiscountBadge } from './RedDiscountBadge';
import { ImageLightboxModal, LightboxImageItem } from './ImageLightboxModal';

interface ProductMediaBoxProps {
  product: Product;
  language: AppLanguage;
  className?: string;
}

export const ProductMediaBox: React.FC<ProductMediaBoxProps> = ({
  product,
  language,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const [showZoom, setShowZoom] = useState(false);
  const t = TRANSLATIONS[language];

  const safeImage =
    typeof product.image === 'string' ? product.image.trim() : '';

  const lightboxImages: LightboxImageItem[] = [
    safeImage,
    ...(product.extraImages || []).map((u) =>
      typeof u === 'string' ? u.trim() : ''
    ),
  ]
    .filter(Boolean)
    .map((url, idx) => ({
      url,
      caption: getLocalizedProductName(product, language),
      subcaption:
        idx === 0 ? product.sku : `${product.sku} · #${idx + 1}`,
    }));

  return (
    <>
      <div
        className={`relative w-full overflow-hidden bg-white ${className}`}
      >
        {/* Top-Left Promo Badges: Red Discount & Buy 1 Get 1 */}
        <div className="absolute top-2.5 left-2.5 z-20 flex flex-wrap items-center gap-1.5 pointer-events-none">
          {product.discountPercent && product.discountPercent > 0 && (
            <RedDiscountBadge discountPercent={product.discountPercent} />
          )}
          {product.isBuyOneGetOne && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-rose-600 to-orange-500 text-white px-2 py-0.5 text-[10px] font-bold shadow-xs whitespace-nowrap">
              {t.bogoBadge}
            </span>
          )}
        </div>

        {/* 1-Tap Full-Screen Zoom Button across all stores & menus */}
        {!imgError && safeImage && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowZoom(true);
            }}
            aria-label="Zoom product image"
            title={language === 'th' ? 'คลิกดูรูปใหญ่และซูม' : 'ຄລິກເບິ່ງຮູບໃຫຍ່ ແລະ ຊູມ'}
            className="absolute top-2 right-2 z-20 w-7 h-7 rounded-full bg-slate-900/60 hover:bg-sky-600 text-white flex items-center justify-center md:backdrop-blur-xs opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity shadow-xs cursor-zoom-in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        )}

        {imgError || !safeImage ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-[#EEF4F8] text-slate-400">
            <Package className="w-8 h-8 mb-1.5" />
            <span className="text-[11px] font-medium text-center line-clamp-1">
              {product.nameEn || product.name}
            </span>
          </div>
        ) : product.isBuyOneGetOne ? (
          /* Buy 1 Get 1 Visual: Two clearly visible product units side-by-side */
          <div className="w-full h-full relative bg-[#F8FBFE] flex items-center justify-center p-2">
            <div className="relative w-full h-full flex items-center justify-center">
              <img
                src={safeImage}
                alt={`${product.name} (1)`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-[54%] h-[76%] object-contain -translate-x-[16%] -rotate-3 drop-shadow-sm transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <img
                src={safeImage}
                alt={`${product.name} (2)`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-[54%] h-[76%] object-contain translate-x-[16%] translate-y-[4%] rotate-3 drop-shadow-md transition-transform duration-300 group-hover:scale-[1.05]"
              />
            </div>
            <span className="absolute bottom-2 right-2 z-10 px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold font-mono-tabular">
              ×2
            </span>
          </div>
        ) : (
          <img
            src={safeImage}
            alt={product.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        )}
      </div>

      {showZoom && (
        <ImageLightboxModal
          isOpen={showZoom}
          images={lightboxImages}
          initialIndex={0}
          onClose={() => setShowZoom(false)}
        />
      )}
    </>
  );
};
