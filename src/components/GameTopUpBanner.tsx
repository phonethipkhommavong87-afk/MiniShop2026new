import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Gamepad2,
  Gem,
  Package,
  Sparkles,
  Zap,
  LayoutGrid,
} from 'lucide-react';
import { AppLanguage } from '../types/shop';
import { PageNavBar } from './PageNavBar';
import {
  BANNER_GAME_FREEFIRE_URL,
  BANNER_GAME_MLBB_URL,
  BANNER_GAME_PUBG_MOBILE_URL,
  BANNER_GAME_ROV_URL,
  LOGO_GAME_FREEFIRE_URL,
  LOGO_GAME_MLBB_URL,
  LOGO_GAME_PUBG_MOBILE_URL,
  LOGO_GAME_ROV_URL,
  LOGO_GAMING_CATEGORY_URL,
} from '../data/brandLogos';
import { useCurrency } from '../context/CurrencyContext';

export interface GameTopUpItem {
  id: string;
  name: string;
  currencyName: string;
  discountBadge: string;
  headline: string;
  subtitle: string;
  description?: string;
  regularPrice?: number;
  promoPrice?: number;
  stock?: number;
  image: string;
  logoUrl?: string;
  logoBgClass?: string;
  logoImgClass?: string;
  gradient: string;
  accentColor: string;
  isCustom?: boolean;
}

export const GAME_TOPUP_LIST: GameTopUpItem[] = [
  {
    id: 'pubg-mobile',
    name: 'PUBG Mobile',
    currencyName: 'UC (Unknown Cash)',
    discountBadge: 'ຫຼຸດສູງສຸດ 18%',
    headline: 'ເຕີມ UC PUBG Mobile ເປີດ Royale Pass',
    subtitle: 'ລາຄາປະຢັດກວ່າໃນເກມ ຮອງຮັບຊຳລະຜ່ານບັນຊີຮ້ານຄ້າໄດ້ທັນທີ',
    description:
      'ແພັກເກັດເຕີມ 660 UC + ໂບນັດສຳລັບ PUBG Mobile ໃຊ້ແຄ່ Player ID ເຂົ້າໄວພາຍໃນ 5 ວິນາທີ ປອດໄພ 100%',
    regularPrice: 220000,
    promoPrice: 180000,
    stock: 99,
    image: BANNER_GAME_PUBG_MOBILE_URL,
    logoUrl: LOGO_GAME_PUBG_MOBILE_URL,
    logoBgClass: 'bg-slate-900',
    logoImgClass: 'object-cover',
    gradient: 'from-[#1E293B] via-[#0F766E] to-[#0284C7]',
    accentColor: 'text-amber-200',
  },
  {
    id: 'mlbb',
    name: 'Mobile Legends: Bang Bang',
    currencyName: 'ເພັດ (Diamonds)',
    discountBadge: 'ຫຼຸດພິເສດ 15%',
    headline: 'ເຕີມເພັດ MLBB Weekly Diamond Pass',
    subtitle: 'ຮັບເພັດລາຍອາທິດຄຸ້ມກວ່າເກົ່າ ພ້ອມສິດສຸ່ມສະກິນລະດັບ Epic',
    description:
      'ແພັກເກັດເພັດ 250 + 25 ໂບນັດ ແລະ Weekly Diamond Pass ໃຊ້ User ID + Zone ID ເຂົ້າທັນທີ',
    regularPrice: 115000,
    promoPrice: 98000,
    stock: 120,
    image: BANNER_GAME_MLBB_URL,
    logoUrl: LOGO_GAME_MLBB_URL,
    logoBgClass: 'bg-slate-900',
    logoImgClass: 'object-cover',
    gradient: 'from-[#0C4A6E] via-[#1D4ED8] to-[#4F46E5]',
    accentColor: 'text-sky-200',
  },
  {
    id: 'freefire',
    name: 'Free Fire',
    currencyName: 'ເພັດ (Diamonds)',
    discountBadge: 'ໂບນັດເພັດ +20%',
    headline: 'ເຕີມເພັດ Free Fire ຮັບໂບນັດເພັດຟຣີທັນທີ',
    subtitle: 'ເຕີມງ່າຍ ໃຊ້ແຄ່ UID ປອດໄພ 100% ບໍ່ຕ້ອງໃຊ້ລະຫັດຜ່ານ',
    description:
      'ແພັກເກັດເພັດ 520 Diamonds + ໂບນັດພິເສດ ເຕີມຜ່ານ UID ໂດຍກົງ ເຂົ້າໄວ ປອດໄພ 100%',
    regularPrice: 130000,
    promoPrice: 105000,
    stock: 150,
    image: BANNER_GAME_FREEFIRE_URL,
    logoUrl: LOGO_GAME_FREEFIRE_URL,
    logoBgClass: 'bg-slate-900',
    logoImgClass: 'object-cover',
    gradient: 'from-[#0F172A] via-[#0369A1] to-[#0284C7]',
    accentColor: 'text-cyan-200',
  },
  {
    id: 'rov',
    name: 'RoV : Arena of Valor',
    currencyName: 'ຄູປອງ (Vouchers)',
    discountBadge: 'ຫຼຸດສູງສຸດ 15%',
    headline: 'ເຕີມຄູປອງ RoV ສຸດຄຸ້ມ ໂບນັດພິເສດ',
    subtitle: 'ເຂົ້າທັນທີພາຍໃນ 5 ວິນາທີ ພ້ອມສ່ວນຫຼຸດຄູປອງ ແລະ ສະກິນໃໝ່ລ່າສຸດ',
    description:
      'ແພັກເກັດ 350 ຄູປອງ (Vouchers) ສຳລັບຊື້ສະກິນ ແລະ Valor Pass ໃຊ້ OpenID ເຂົ້າໄວທັນໃຈ',
    regularPrice: 145000,
    promoPrice: 123000,
    stock: 110,
    image: BANNER_GAME_ROV_URL,
    logoUrl: LOGO_GAME_ROV_URL,
    logoBgClass: 'bg-black',
    logoImgClass: 'object-contain p-1',
    gradient: 'from-[#0F172A] via-[#1E3A8A] to-[#0284C7]',
    accentColor: 'text-cyan-300',
  },
];

const DEFAULT_GAME_BY_ID = new Map(GAME_TOPUP_LIST.map((g) => [g.id, g]));

/**
 * Normalizes persisted game top-up records so legacy "pubg" entries are migrated
 * cleanly to "pubg-mobile" with the new PUBG Mobile icon & banner, while preserving
 * all Admin-created or Admin-edited games.
 */
export function normalizeGameTopUpList(
  incoming?: GameTopUpItem[] | null
): GameTopUpItem[] {
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return GAME_TOPUP_LIST;
  }

  const normalized: GameTopUpItem[] = [];
  const seenIds = new Set<string>();

  for (const raw of incoming) {
    if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string') continue;
    const mappedId = raw.id === 'pubg' ? 'pubg-mobile' : raw.id;
    if (seenIds.has(mappedId)) continue;
    seenIds.add(mappedId);

    const def = DEFAULT_GAME_BY_ID.get(mappedId);
    const hasLegacyBundledBanner =
      typeof raw.image === 'string' &&
      (raw.image.includes('game_topup_banner_') || !raw.image.trim());

    if (def) {
      normalized.push({
        ...def,
        ...raw,
        id: mappedId,
        name: raw.id === 'pubg' ? def.name : raw.name || def.name,
        image: hasLegacyBundledBanner ? def.image : raw.image || def.image,
        logoUrl: raw.logoUrl || def.logoUrl,
        description: raw.description || def.description,
        regularPrice:
          typeof raw.regularPrice === 'number' && Number.isFinite(raw.regularPrice)
            ? raw.regularPrice
            : def.regularPrice,
        promoPrice:
          typeof raw.promoPrice === 'number' && Number.isFinite(raw.promoPrice)
            ? raw.promoPrice
            : def.promoPrice,
        stock:
          typeof raw.stock === 'number' && Number.isFinite(raw.stock)
            ? raw.stock
            : def.stock,
      });
    } else {
      normalized.push({
        ...raw,
        id: mappedId,
        gradient: raw.gradient || 'from-[#0F172A] via-[#0369A1] to-[#0284C7]',
        accentColor: raw.accentColor || 'text-cyan-200',
      });
    }
  }

  return normalized.length > 0 ? normalized : GAME_TOPUP_LIST;
}

interface GameTopUpBannerProps {
  language: AppLanguage;
  games?: GameTopUpItem[];
  onSelectGame: (game: GameTopUpItem) => void;
  onViewAllGames?: () => void;
}

export const GameTopUpBanner: React.FC<GameTopUpBannerProps> = ({
  language,
  games,
  onSelectGame,
  onViewAllGames,
}) => {
  const gameList = games && games.length > 0 ? games : GAME_TOPUP_LIST;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const isHorizontalRef = useRef<boolean | null>(null);
  const didSwipeRef = useRef<boolean>(false);

  const safeIndex = gameList.length > 0 ? activeIndex % gameList.length : 0;

  // Auto-slide every 2.8 seconds
  useEffect(() => {
    if (isPaused || isDragging || gameList.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % gameList.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [isPaused, isDragging, gameList.length]);

  const startDrag = (x: number, y: number) => {
    startXRef.current = x;
    startYRef.current = y;
    isHorizontalRef.current = null;
    didSwipeRef.current = false;
    setIsDragging(true);
    setDragOffset(0);
  };

  const moveDrag = (x: number, y: number) => {
    if (startXRef.current === null || startYRef.current === null) return;
    const dx = x - startXRef.current;
    const dy = y - startYRef.current;
    if (isHorizontalRef.current === null) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      isHorizontalRef.current = Math.abs(dx) >= Math.abs(dy);
    }
    if (isHorizontalRef.current) {
      setDragOffset(dx);
      if (Math.abs(dx) > 8) didSwipeRef.current = true;
    }
  };

  const endDrag = () => {
    if (startXRef.current === null) return;
    const threshold = 38;
    if (isHorizontalRef.current && gameList.length > 0) {
      if (dragOffset <= -threshold) {
        setActiveIndex((prev) => (prev + 1) % gameList.length);
      } else if (dragOffset >= threshold) {
        setActiveIndex((prev) => (prev - 1 + gameList.length) % gameList.length);
      }
    }
    startXRef.current = null;
    startYRef.current = null;
    isHorizontalRef.current = null;
    setIsDragging(false);
    setDragOffset(0);
  };

  const sectionTitle =
    language === 'en'
      ? 'Game Top-Up Center'
      : language === 'zh'
      ? '热门游戏充值特惠'
      : 'ໂປຣໂມຊັນເຕີມເກມ ແລະ ເພັດລາຄາພິເສດ';

  const ctaLabel =
    language === 'en'
      ? 'Top Up Now'
      : language === 'zh'
      ? '立即充值'
      : 'ເຕີມທັນທີ';

  const popularCountLabel =
    language === 'en'
      ? `${gameList.length} Games`
      : language === 'zh'
      ? `${gameList.length} 款游戏`
      : `ເບິ່ງທັງໝົດ (${gameList.length} ເກມ)`;

  return (
    <section aria-label={sectionTitle} className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-white/95 border border-sky-200 flex items-center justify-center shadow-xs overflow-hidden p-0.5 shrink-0">
            <img
              src={LOGO_GAMING_CATEGORY_URL}
              alt="ເຕີມເກມ"
              className="w-full h-full object-contain"
            />
          </span>
          <h2 className="font-display text-sm sm:text-base font-extrabold text-[#0A2540] truncate">
            {sectionTitle}
          </h2>
        </div>

        {onViewAllGames ? (
          <button
            type="button"
            onClick={onViewAllGames}
            className="glass-capsule px-3 py-1 rounded-full inline-flex items-center gap-1 text-[11px] font-bold text-[#0B3B68] hover:text-[#0284C7] shrink-0 cursor-pointer"
          >
            <Gem className="w-3.5 h-3.5 text-cyan-600" />
            <span>{popularCountLabel}</span>
          </button>
        ) : (
          <div className="flex items-center gap-1 text-[11px] font-semibold text-sky-700 shrink-0">
            <Gem className="w-3.5 h-3.5 text-cyan-500" />
            <span>{popularCountLabel}</span>
          </div>
        )}
      </div>

      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => {
          setIsPaused(false);
          if (isDragging) endDrag();
        }}
        onTouchStart={(e) => {
          const touch = e.touches[0];
          if (touch) startDrag(touch.clientX, touch.clientY);
        }}
        onTouchMove={(e) => {
          const touch = e.touches[0];
          if (touch) moveDrag(touch.clientX, touch.clientY);
        }}
        onTouchEnd={endDrag}
        onTouchCancel={endDrag}
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          startDrag(e.clientX, e.clientY);
        }}
        onMouseMove={(e) => {
          if (isDragging) moveDrag(e.clientX, e.clientY);
        }}
        onMouseUp={endDrag}
        onClickCapture={(e) => {
          if (didSwipeRef.current) {
            e.preventDefault();
            e.stopPropagation();
            didSwipeRef.current = false;
          }
        }}
        className="relative rounded-3xl overflow-hidden shadow-[0_18px_40px_-14px_rgba(7,37,79,0.42)] border border-white/80 select-none touch-pan-y cursor-grab active:cursor-grabbing"
      >
        <div
          className={`flex ${
            isDragging
              ? 'transition-none'
              : 'transition-transform duration-500 ease-out'
          }`}
          style={{
            transform: `translateX(calc(-${safeIndex * 100}% + ${dragOffset}px))`,
          }}
        >
          {gameList.map((game) => (
            <div
              key={game.id}
              className={`w-full shrink-0 min-h-[195px] sm:min-h-[245px] lg:min-h-[275px] bg-gradient-to-r ${game.gradient} text-white relative overflow-hidden flex items-center`}
            >
              {/* Responsive Cover Game Background Image (no stretching or clipping distortion) */}
              <img
                src={game.image}
                alt={game.name}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
              />
              {/* Crisp readable overlay keeping vivid game artwork visible on right */}
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/50 to-slate-950/20 pointer-events-none" />
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/65 to-transparent pointer-events-none" />

              <div className="relative z-10 w-full p-4 sm:p-6 lg:p-8 pb-9 sm:pb-9 flex items-center justify-between gap-4">
                <div className="space-y-2 max-w-xl min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/55 border border-white/25 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                      {game.logoUrl ? (
                        <img
                          src={game.logoUrl}
                          alt={game.name}
                          className={`w-4 h-4 rounded-sm shrink-0 ${game.logoBgClass || 'bg-slate-900'} ${game.logoImgClass || 'object-cover'}`}
                        />
                      ) : (
                        <Gamepad2 className="w-3 h-3 text-cyan-300" />
                      )}
                      <span>{game.name}</span>
                    </span>
                    {game.discountBadge && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 px-2.5 py-0.5 text-[11px] font-extrabold shadow-xs">
                        <Sparkles className="w-3 h-3" />
                        <span>{game.discountBadge}</span>
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-base sm:text-2xl font-extrabold leading-snug drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                    {game.headline || game.name}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-white/90 leading-relaxed line-clamp-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]">
                    {game.description || game.subtitle}
                  </p>

                  <div className="pt-1 flex items-center gap-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => onSelectGame(game)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-md transition-transform active:scale-[0.98] cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 fill-slate-950" />
                      <span>{ctaLabel}</span>
                    </button>
                    <span className={`text-[11px] font-bold ${game.accentColor} drop-shadow`}>
                      {game.currencyName}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectGame(game)}
                  className={`relative w-20 h-20 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-white/60 shadow-2xl shrink-0 hover:scale-[1.03] transition-transform cursor-pointer ${
                    game.logoUrl ? game.logoBgClass || 'bg-slate-900' : 'bg-slate-900'
                  }`}
                  aria-label={game.name}
                >
                  <img
                    src={game.logoUrl || game.image}
                    alt={game.name}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full ${
                      game.logoUrl ? game.logoImgClass || 'object-cover' : 'object-cover'
                    }`}
                  />
                  <span className="absolute bottom-1 right-1 bg-slate-950/85 text-cyan-300 text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                    {ctaLabel}
                  </span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Left / Right arrows on desktop */}
        {gameList.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setActiveIndex(
                  (prev) => (prev - 1 + gameList.length) % gameList.length
                )
              }
              aria-label="ເກມກ່ອນໜ້າ"
              className="hidden sm:flex absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 text-white items-center justify-center transition-colors z-20 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev + 1) % gameList.length)
              }
              aria-label="ເກມຖັດໄປ"
              className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 text-white items-center justify-center transition-colors z-20 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Slide dots */}
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
              {gameList.map((game, idx) => (
                <button
                  key={`dot-${game.id}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={game.name}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === safeIndex ? 'w-6 bg-cyan-300' : 'w-1.5 bg-white/55 hover:bg-white/85'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Quick game chips under banner with official game logos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {gameList.slice(0, 8).map((game) => (
          <button
            key={`chip-${game.id}`}
            type="button"
            onClick={() => onSelectGame(game)}
            className="glass-card flex items-center justify-between gap-2 px-2.5 py-2 rounded-2xl hover:border-sky-300 transition-all text-left cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              {game.logoUrl ? (
                <div
                  className={`w-9 h-9 rounded-xl overflow-hidden border border-sky-100 shrink-0 shadow-2xs ${
                    game.logoBgClass || 'bg-slate-900'
                  }`}
                >
                  <img
                    src={game.logoUrl}
                    alt={game.name}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full ${game.logoImgClass || 'object-cover'}`}
                  />
                </div>
              ) : (
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-slate-800 to-teal-700 text-white flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0A2540] truncate">
                  {game.name.split(':')[0]}
                </p>
                <p className="text-[10px] font-semibold text-sky-600 truncate">
                  {game.discountBadge}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-extrabold text-white btn-3d-blue px-2.5 py-1 rounded-full shrink-0">
              {ctaLabel}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};

interface GameTopUpComingSoonViewProps {
  game: GameTopUpItem | null;
  games?: GameTopUpItem[];
  language: AppLanguage;
  onSelectGame?: (game: GameTopUpItem | null) => void;
  onBack: () => void;
  onGoHome: () => void;
}

export const GameTopUpComingSoonView: React.FC<GameTopUpComingSoonViewProps> = ({
  game,
  games,
  language,
  onSelectGame,
  onBack,
  onGoHome,
}) => {
  const { formatPrice } = useCurrency();
  const gameList = games && games.length > 0 ? games : GAME_TOPUP_LIST;

  // All-games hub view when user clicks the "ເຕີມເກມ" category button (game === null)
  if (!game) {
    return (
      <section className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-16 min-h-[75vh] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white border border-sky-200 shadow-sm p-1 flex items-center justify-center shrink-0">
              <img
                src={LOGO_GAMING_CATEGORY_URL}
                alt="ເຕີມເກມ"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0A2540]">
                ເຕີມເກມອອນລາຍ
              </h1>
              <p className="text-xs sm:text-sm text-[#3C5675] font-medium">
                ເລືອກເກມທີ່ຕ້ອງການເຕີມເງິນທັງໝົດ ({gameList.length} ເກມ)
              </p>
            </div>
          </div>

          <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-5">
          {gameList.map((item) => {
            const hasPromo =
              typeof item.promoPrice === 'number' &&
              item.promoPrice > 0 &&
              typeof item.regularPrice === 'number' &&
              item.regularPrice > item.promoPrice;
            const displayPrice =
              typeof item.promoPrice === 'number' && item.promoPrice > 0
                ? item.promoPrice
                : item.regularPrice || 0;
            const isOutOfStock = typeof item.stock === 'number' && item.stock <= 0;

            return (
              <article
                key={item.id}
                className="product-card-opt glass-card rounded-3xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  {/* Responsive Cover Banner Header */}
                  <div className={`relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-r ${item.gradient}`}>
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />

                    {item.discountBadge && (
                      <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 px-2.5 py-0.5 text-[11px] font-extrabold shadow-sm">
                        <Sparkles className="w-3 h-3" />
                        <span>{item.discountBadge}</span>
                      </span>
                    )}

                    <div className="absolute bottom-3 left-3 right-3 flex items-end gap-2.5">
                      <div
                        className={`w-12 h-12 rounded-2xl overflow-hidden border-2 border-white/80 shadow-lg shrink-0 ${
                          item.logoBgClass || 'bg-slate-900'
                        }`}
                      >
                        {item.logoUrl ? (
                          <img
                            src={item.logoUrl}
                            alt={item.name}
                            className={`w-full h-full ${item.logoImgClass || 'object-cover'}`}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-cyan-300">
                            <Gamepad2 className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 text-white">
                        <h2 className="font-display text-sm sm:text-base font-extrabold leading-tight truncate drop-shadow">
                          {item.name}
                        </h2>
                        <p className="text-[11px] text-cyan-200 font-semibold truncate">
                          {item.currencyName}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card Details */}
                  <div className="p-4 space-y-2.5">
                    <p className="text-xs font-bold text-[#0A2540] line-clamp-1">
                      {item.headline}
                    </p>
                    <p className="text-xs text-[#3C5675] leading-relaxed line-clamp-2 min-h-[36px]">
                      {item.description || item.subtitle}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="min-w-0">
                        {displayPrice > 0 && (
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="font-mono-tabular text-base font-extrabold text-[#0369A1]">
                              {formatPrice(displayPrice)}
                            </span>
                            {hasPromo && item.regularPrice && (
                              <span className="font-mono-tabular text-[11px] text-slate-400 line-through">
                                {formatPrice(item.regularPrice)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {typeof item.stock === 'number' && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono-tabular shrink-0 ${
                            isOutOfStock
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-sky-50 text-sky-800 border border-sky-200'
                          }`}
                        >
                          <Package className="w-3 h-3" />
                          <span>
                            {isOutOfStock ? 'ສິນຄ້າໝົດ' : `ສະຕັອກ ${item.stock}`}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1">
                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => onSelectGame?.(item)}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl btn-3d-blue text-white text-xs sm:text-sm font-extrabold disabled:opacity-50 cursor-pointer"
                  >
                    <Zap className="w-4 h-4 fill-white" />
                    <span>{isOutOfStock ? 'ສິນຄ້າໝົດຊົ່ວຄາວ' : 'ເລືອກເຕີມເກມນີ້'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  // Single Game Detail View
  const activeGame = game;
  const hasPromo =
    typeof activeGame.promoPrice === 'number' &&
    activeGame.promoPrice > 0 &&
    typeof activeGame.regularPrice === 'number' &&
    activeGame.regularPrice > activeGame.promoPrice;
  const displayPrice =
    typeof activeGame.promoPrice === 'number' && activeGame.promoPrice > 0
      ? activeGame.promoPrice
      : activeGame.regularPrice || 0;

  return (
    <section className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-16 min-h-[75vh] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {activeGame.logoUrl ? (
            <div
              className={`w-11 h-11 rounded-xl overflow-hidden border border-sky-200 shadow-sm shrink-0 ${
                activeGame.logoBgClass || 'bg-slate-900'
              }`}
            >
              <img
                src={activeGame.logoUrl}
                alt={activeGame.name}
                className={`w-full h-full ${activeGame.logoImgClass || 'object-cover'}`}
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-sm">
              <Gamepad2 className="w-5 h-5" />
            </div>
          )}
          <div>
            <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#0A2540]">
              {activeGame.name}
            </h1>
            <p className="text-xs text-[#3C5675]">{activeGame.currencyName}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onSelectGame && (
            <button
              type="button"
              onClick={() => onSelectGame(null)}
              className="glass-capsule inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-[#0B3B68] hover:text-[#0284C7] cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>ເບິ່ງເກມທັງໝົດ ({gameList.length})</span>
            </button>
          )}
          <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
        </div>
      </div>

      <div className="glass-panel rounded-3xl overflow-hidden">
        <div className={`relative h-48 sm:h-64 lg:h-72 bg-gradient-to-r ${activeGame.gradient}`}>
          <img
            src={activeGame.image}
            alt={activeGame.name}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/88 via-slate-950/35 to-transparent flex items-end justify-between gap-4 p-5 sm:p-6">
            <div className="text-white space-y-1.5 min-w-0">
              {activeGame.discountBadge && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-950 px-3 py-0.5 text-xs font-extrabold">
                  {activeGame.discountBadge}
                </span>
              )}
              <h2 className="font-display text-xl sm:text-2xl font-extrabold drop-shadow">
                {activeGame.headline || activeGame.name}
              </h2>
              {displayPrice > 0 && (
                <div className="flex items-baseline gap-2 flex-wrap pt-0.5">
                  <span className="font-mono-tabular text-lg sm:text-xl font-extrabold text-cyan-300">
                    {formatPrice(displayPrice)}
                  </span>
                  {hasPromo && activeGame.regularPrice && (
                    <span className="font-mono-tabular text-xs text-white/70 line-through">
                      {formatPrice(activeGame.regularPrice)}
                    </span>
                  )}
                  {typeof activeGame.stock === 'number' && (
                    <span className="text-[11px] font-bold text-white/90 bg-white/15 px-2.5 py-0.5 rounded-full">
                      ສະຕັອກ: {activeGame.stock}
                    </span>
                  )}
                </div>
              )}
            </div>
            {activeGame.logoUrl && (
              <div
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-white/60 shadow-xl shrink-0 ${
                  activeGame.logoBgClass || 'bg-slate-900'
                }`}
              >
                <img
                  src={activeGame.logoUrl}
                  alt={activeGame.name}
                  className={`w-full h-full ${activeGame.logoImgClass || 'object-cover'}`}
                />
              </div>
            )}
          </div>
        </div>

        <div className="p-6 sm:p-10 text-center space-y-4">
          {activeGame.description && (
            <p className="text-sm font-medium text-[#0A2540] max-w-xl mx-auto leading-relaxed bg-sky-50/80 border border-sky-100 rounded-2xl px-4 py-3">
              {activeGame.description}
            </p>
          )}
          <div className="w-16 h-16 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 mx-auto flex items-center justify-center shadow-xs">
            <Clock className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#0A2540]">
              ໄວໆ ນີ້
            </p>
            <p className="text-xs sm:text-sm text-[#3C5675] max-w-md mx-auto leading-relaxed">
              ລະບົບເຕີມເກມ {activeGame.name} ({activeGame.currencyName}) ກຳລັງກຽມເປີດໃຫ້ບໍລິການຊຳລະອັດຕະໂນມັດໃນ Mini Shop ໂປຣດຕິດຕາມໄວໆ ນີ້
            </p>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            {onSelectGame && (
              <button
                type="button"
                onClick={() => onSelectGame(null)}
                className="btn-3d-blue inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold cursor-pointer"
              >
                <LayoutGrid className="w-4 h-4" />
                <span>ເບິ່ງເກມທັງໝົດ</span>
              </button>
            )}
            <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
          </div>
        </div>
      </div>
    </section>
  );
};
