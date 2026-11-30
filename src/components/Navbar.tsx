import React from 'react';
import { Menu } from 'lucide-react';
import { AppLanguage } from '../types/shop';
import { TRANSLATIONS } from '../i18n/translations';
import { BackReturnButton } from './BackReturnButton';

export type NavbarDesktopView =
  | 'home'
  | 'categories'
  | 'vouchers'
  | 'notifications'
  | 'support'
  | 'profile';

interface NavbarProps {
  cartCount: number;
  activeOrderCount?: number;
  unreadNotificationCount?: number;
  cartPulseKey?: number;
  language: AppLanguage;
  activeView?: string;
  onNavigateView?: (view: NavbarDesktopView) => void;
  onOpenDrawer: () => void;
  onGoHome: () => void;
  onGoBack: () => void;
  onOpenCart: () => void;
  customerName?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  activeOrderCount = 0,
  unreadNotificationCount = 0,
  cartPulseKey = 0,
  language,
  activeView,
  onNavigateView,
  onOpenDrawer,
  onGoHome,
  onGoBack,
  onOpenCart,
  customerName,
}) => {
  const t = TRANSLATIONS[language];

  const desktopLinks: Array<{
    id: NavbarDesktopView;
    label: string;
    badge?: number;
  }> = [
    {
      id: 'home',
      label:
        language === 'th'
          ? 'หน้าหลัก'
          : language === 'en'
          ? 'Home'
          : language === 'zh'
          ? '首页'
          : 'ໜ້າຫຼັກ',
    },
    {
      id: 'categories',
      label:
        language === 'th'
          ? 'สินค้าทั้งหมด'
          : language === 'en'
          ? 'Catalog'
          : language === 'zh'
          ? '全部商品'
          : 'ສິນຄ້າທັງໝົດ',
    },
    {
      id: 'notifications',
      label: t.menuNotifications,
      badge: unreadNotificationCount,
    },
    {
      id: 'support',
      label: t.menuSupport,
    },
    {
      id: 'profile',
      label: t.menuProfile,
    },
  ];

  return (
    <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-md border-b border-sky-100">
      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Left: 3-Line Menu Button (≡) + Mini Shop Title */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label={t.openMenuAria}
            className="relative w-10 h-10 rounded-xl bg-[#F0F9FF] hover:bg-[#E0F2FE] border border-sky-200 flex items-center justify-center text-sky-800 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
            {unreadNotificationCount > 0 && (
              <span className="lg:hidden absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center border border-white shadow-xs">
                {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="text-left min-w-0 focus-visible:outline-2 focus-visible:outline-sky-600 rounded-xl px-1 cursor-pointer"
          >
            <p className="text-[11px] text-slate-400 leading-tight truncate max-w-[140px] sm:max-w-[220px]">
              {customerName ? `${t.welcomeUser} · ${customerName}` : t.welcomeUser}
            </p>
            <p className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 leading-tight whitespace-nowrap">
              Mini Shop
            </p>
          </button>
        </div>

        {/* Center: Clean Horizontal Desktop Navigation Links */}
        {onNavigateView && (
          <nav
            aria-label="Desktop navigation"
            className="hidden lg:flex items-center gap-6 xl:gap-8 text-sm font-medium text-slate-600"
          >
            {desktopLinks.map((link) => {
              const isActive = activeView === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onNavigateView(link.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'text-sky-700 font-bold border-b-2 border-sky-600'
                      : 'text-slate-600 hover:text-sky-800'
                  }`}
                >
                  <span>{link.label}</span>
                  {link.badge && link.badge > 0 ? (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center">
                      {link.badge > 99 ? '99+' : link.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        )}

        {/* Right: Single-Step Back Return Button + Shopping Bag */}
        <div className="flex items-center gap-2 shrink-0">
          <BackReturnButton
            compact
            onClick={onGoBack}
            label={t.backBtn}
          />

          <button
            id="navbar-cart-button"
            key={cartPulseKey > 0 ? `cart-pop-${cartPulseKey}` : 'cart-idle'}
            type="button"
            onClick={onOpenCart}
            aria-label={`${t.myCartTitle} (${cartCount})`}
            className={`relative w-10 h-10 rounded-full bg-white hover:bg-sky-50 border border-slate-200/80 flex items-center justify-center text-slate-700 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 cursor-pointer ${
              cartPulseKey > 0 ? 'animate-cart-pop border-sky-400 ring-2 ring-sky-200' : ''
            }`}
          >
            <img
              src="/assets/aistudio/images__1__a9da8bee.jpg"
              alt={t.myCartTitle}
              referrerPolicy="no-referrer"
              className="w-6 h-6 object-contain mix-blend-multiply"
            />
            {cartCount > 0 ? (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center shadow-xs">
                {cartCount}
              </span>
            ) : activeOrderCount > 0 ? (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center shadow-xs">
                {activeOrderCount}
              </span>
            ) : null}
            {cartCount > 0 && activeOrderCount > 0 && (
              <span
                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-orange-500 border-2 border-white"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
