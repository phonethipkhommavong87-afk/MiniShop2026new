import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Gamepad2,
  Gem,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AppLanguage } from '../types/shop';
import { PageNavBar } from './PageNavBar';
import mobaBannerImg from '../assets/images/game_topup_banner_moba_1795946740005.jpg';
import rpgBannerImg from '../assets/images/game_topup_banner_rpg_1795946738989.jpg';

export interface GameTopUpItem {
  id: string;
  name: string;
  currencyName: string;
  discountBadge: string;
  headline: string;
  subtitle: string;
  image: string;
  gradient: string;
  accentColor: string;
}

export const GAME_TOPUP_LIST: GameTopUpItem[] = [
  {
    id: 'rov',
    name: 'RoV : Arena of Valor',
    currencyName: 'คูปอง (Vouchers)',
    discountBadge: 'ลดสูงสุด 15%',
    headline: 'เติมคูปอง RoV สุดคุ้ม โบนัสพิเศษ',
    subtitle: 'เข้าทันทีภายใน 5 วินาที พร้อมส่วนลดเพชร & สกินใหม่ล่าสุด',
    image: mobaBannerImg,
    gradient: 'from-[#0F172A] via-[#1E3A8A] to-[#0284C7]',
    accentColor: 'text-cyan-300',
  },
  {
    id: 'freefire',
    name: 'Free Fire MAX',
    currencyName: 'เพชร (Diamonds)',
    discountBadge: 'โบนัสเพชร +20%',
    headline: 'เติมเพชร Free Fire รับโบนัสเพชรฟรีทันที',
    subtitle: 'เติมง่าย ใช้แค่ UID ปลอดภัย 100% ไม่ต้องใช้รหัสผ่าน',
    image: rpgBannerImg,
    gradient: 'from-[#311042] via-[#7C2D12] to-[#EA580C]',
    accentColor: 'text-amber-300',
  },
  {
    id: 'mlbb',
    name: 'Mobile Legends: Bang Bang',
    currencyName: 'เพชร (Diamonds)',
    discountBadge: 'ลดพิเศษ 12%',
    headline: 'เติมเพชร MLBB Weekly Diamond Pass',
    subtitle: 'รับเพชรรายสัปดาห์คุ้มกว่าเดิม พร้อมสิทธิ์สุ่มสกินระดับ Epic',
    image: mobaBannerImg,
    gradient: 'from-[#0C4A6E] via-[#1D4ED8] to-[#4F46E5]',
    accentColor: 'text-sky-200',
  },
  {
    id: 'pubg',
    name: 'PUBG Mobile',
    currencyName: 'UC (Unknown Cash)',
    discountBadge: 'คืนคุ้มสูงสุด 18%',
    headline: 'เติม UC PUBG Mobile เปิด Royale Pass',
    subtitle: 'ราคาประหยัดกว่าในเกม รองรับชำระผ่านบัญชีร้านค้าได้ทันที',
    image: rpgBannerImg,
    gradient: 'from-[#1E293B] via-[#0F766E] to-[#0284C7]',
    accentColor: 'text-emerald-300',
  },
];

interface GameTopUpBannerProps {
  language: AppLanguage;
  onSelectGame: (game: GameTopUpItem) => void;
}

export const GameTopUpBanner: React.FC<GameTopUpBannerProps> = ({
  language,
  onSelectGame,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const isHorizontalRef = useRef<boolean | null>(null);
  const didSwipeRef = useRef<boolean>(false);

  // Auto-slide every 2 seconds as requested
  useEffect(() => {
    if (isPaused || isDragging) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % GAME_TOPUP_LIST.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [isPaused, isDragging]);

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
    if (isHorizontalRef.current) {
      if (dragOffset <= -threshold) {
        setActiveIndex((prev) => (prev + 1) % GAME_TOPUP_LIST.length);
      } else if (dragOffset >= threshold) {
        setActiveIndex(
          (prev) => (prev - 1 + GAME_TOPUP_LIST.length) % GAME_TOPUP_LIST.length
        );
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
      : language === 'lo'
      ? 'ໂປຣໂມຊັນເຕີມເກມສຸດຄຸ້ມ'
      : 'โปรโมชั่นเติมเกม & เพชรราคาพิเศษ';

  const ctaLabel =
    language === 'en'
      ? 'Top Up Now'
      : language === 'zh'
      ? '立即充值'
      : language === 'lo'
      ? 'ເຕີມທັນທີ'
      : 'เติมทันที';

  return (
    <section aria-label={sectionTitle} className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-xs">
            <Gamepad2 className="w-4 h-4" />
          </span>
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
            {sectionTitle}
          </h2>
        </div>

        <div className="flex items-center gap-1 text-[11px] font-semibold text-sky-700">
          <Gem className="w-3.5 h-3.5 text-cyan-500" />
          <span>{GAME_TOPUP_LIST.length} เกมยอดนิยม</span>
        </div>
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
        className="relative rounded-3xl overflow-hidden shadow-md border border-sky-200/80 select-none touch-pan-y cursor-grab active:cursor-grabbing"
      >
        <div
          className={`flex ${
            isDragging
              ? 'transition-none'
              : 'transition-transform duration-500 ease-out'
          }`}
          style={{
            transform: `translateX(calc(-${activeIndex * 100}% + ${dragOffset}px))`,
          }}
        >
          {GAME_TOPUP_LIST.map((game) => (
            <div
              key={game.id}
              className={`w-full shrink-0 bg-gradient-to-r ${game.gradient} text-white relative overflow-hidden`}
            >
              <img
                src={game.image}
                alt={game.name}
                className="absolute inset-0 w-full h-full object-cover opacity-35 mix-blend-luminosity pointer-events-none"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-900/55 to-transparent pointer-events-none" />

              <div className="relative z-10 p-4 sm:p-6 pb-8 sm:pb-8 flex items-center justify-between gap-4">
                <div className="space-y-2 max-w-lg min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 backdrop-blur-xs border border-white/20 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <Gamepad2 className="w-3 h-3 text-cyan-300" />
                      <span>{game.name}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 px-2.5 py-0.5 text-[11px] font-extrabold shadow-xs">
                      <Sparkles className="w-3 h-3" />
                      <span>{game.discountBadge}</span>
                    </span>
                  </div>

                  <h3 className="font-display text-base sm:text-xl font-extrabold leading-snug">
                    {game.headline}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-white/85 leading-relaxed line-clamp-2">
                    {game.subtitle}
                  </p>

                  <div className="pt-1 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectGame(game)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-md transition-all active:scale-[0.98]"
                    >
                      <Zap className="w-3.5 h-3.5 fill-slate-950" />
                      <span>{ctaLabel}</span>
                    </button>
                    <span className={`text-[11px] font-semibold ${game.accentColor}`}>
                      {game.currencyName}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectGame(game)}
                  className="hidden sm:block relative w-36 h-24 rounded-2xl overflow-hidden border-2 border-white/30 shadow-xl shrink-0 hover:scale-[1.03] transition-transform"
                  aria-label={game.name}
                >
                  <img
                    src={game.image}
                    alt={game.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1.5 right-1.5 bg-slate-950/75 text-cyan-300 text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-xs">
                    {ctaLabel}
                  </span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Left / Right arrows on desktop */}
        <button
          type="button"
          onClick={() =>
            setActiveIndex(
              (prev) => (prev - 1 + GAME_TOPUP_LIST.length) % GAME_TOPUP_LIST.length
            )
          }
          aria-label="Previous game"
          className="hidden sm:flex absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/30 hover:bg-black/50 text-white items-center justify-center transition-colors z-20"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() =>
            setActiveIndex((prev) => (prev + 1) % GAME_TOPUP_LIST.length)
          }
          aria-label="Next game"
          className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/30 hover:bg-black/50 text-white items-center justify-center transition-colors z-20"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Slide dots */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
          {GAME_TOPUP_LIST.map((game, idx) => (
            <button
              key={`dot-${game.id}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={game.name}
              className={`h-1.5 rounded-full transition-all ${
                idx === activeIndex ? 'w-6 bg-cyan-300' : 'w-1.5 bg-white/45 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Quick game chips under banner for instant tap */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {GAME_TOPUP_LIST.map((game) => (
          <button
            key={`chip-${game.id}`}
            type="button"
            onClick={() => onSelectGame(game)}
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white hover:bg-sky-50 border border-sky-100 hover:border-sky-300 shadow-xs transition-all text-left"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">
                {game.name.split(':')[0]}
              </p>
              <p className="text-[10px] font-semibold text-sky-600 truncate">
                {game.discountBadge}
              </p>
            </div>
            <span className="text-[10px] font-extrabold text-white bg-sky-600 px-2 py-1 rounded-lg shrink-0">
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
  language: AppLanguage;
  onBack: () => void;
  onGoHome: () => void;
}

export const GameTopUpComingSoonView: React.FC<GameTopUpComingSoonViewProps> = ({
  game,
  language,
  onBack,
  onGoHome,
}) => {
  const activeGame = game || GAME_TOPUP_LIST[0];

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-16 min-h-[65vh] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-sm">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-sky-950">
              {activeGame.name}
            </h1>
            <p className="text-xs text-slate-500">{activeGame.currencyName}</p>
          </div>
        </div>

        <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
      </div>

      <div className="bg-white border border-sky-100 rounded-3xl overflow-hidden shadow-sm">
        <div className={`relative h-44 sm:h-52 bg-gradient-to-r ${activeGame.gradient}`}>
          <img
            src={activeGame.image}
            alt={activeGame.name}
            className="w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/35 to-transparent flex items-end p-6">
            <div className="text-white space-y-1">
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400 text-slate-950 px-2.5 py-0.5 text-xs font-extrabold">
                {activeGame.discountBadge}
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold">
                {activeGame.headline}
              </h2>
            </div>
          </div>
        </div>

        <div className="p-8 sm:p-10 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 mx-auto flex items-center justify-center shadow-xs">
            <Clock className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <p className="font-display text-2xl sm:text-3xl font-extrabold text-sky-900">
              เร็วๆ นี้
            </p>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              ระบบเติมเกม {activeGame.name} ({activeGame.currencyName}) กำลังเตรียมเปิดให้บริการอย่างเป็นทางการใน Mini Shop โปรดติดตามเร็วๆ นี้
            </p>
          </div>
          <div className="pt-2 flex justify-center">
            <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
          </div>
        </div>
      </div>
    </section>
  );
};
