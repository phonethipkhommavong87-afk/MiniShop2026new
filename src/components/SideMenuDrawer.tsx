import React from 'react';
import {
  User,
  Bell,
  Headphones,
  Globe,
  FileText,
  LogOut,
  ArrowLeftRight,
  ChevronRight,
  Store,
} from 'lucide-react';
import { AppLanguage } from '../types/shop';
import { LANGUAGE_OPTIONS, TRANSLATIONS } from '../i18n/translations';
import { useCurrency } from '../context/CurrencyContext';
import { BackReturnButton } from './BackReturnButton';
import { LOGO_STORE_CREDIT_URL, LOGO_VOUCHER_URL } from '../data/brandLogos';

export type DrawerSection =
  | 'profile'
  | 'credit'
  | 'vouchers'
  | 'kyc'
  | 'notifications'
  | 'support'
  | 'language'
  | 'terms'
  | 'shop_registration';

interface SideMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  language: AppLanguage;
  onSelectSection: (section: DrawerSection) => void;
  onSwitchAccount: () => void;
  onLogout: () => void;
  customerName?: string;
  customerPhone?: string;
  customerAvatarUrl?: string;
  customerAvatarFrameColor?: string;
  storeCreditBalance?: number;
  savedVoucherCount?: number;
  isKycVerified?: boolean;
  notificationCount?: number;
  shopApplicationStatus?: 'pending' | 'rejected' | 'approved' | null;
}

export const SideMenuDrawer: React.FC<SideMenuDrawerProps> = ({
  open,
  onClose,
  language,
  onSelectSection,
  onSwitchAccount,
  onLogout,
  customerName,
  customerPhone,
  customerAvatarUrl,
  customerAvatarFrameColor,
  storeCreditBalance = 0,
  savedVoucherCount = 0,
  isKycVerified = false,
  notificationCount = 0,
  shopApplicationStatus = null,
}) => {
  const { currency, currencyOption, formatPrice } = useCurrency();

  if (!open) return null;

  const t = TRANSLATIONS[language];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start bg-[#0C4A6E]/35 backdrop-blur-xs touch-none"
      role="dialog"
      aria-modal="true"
      aria-label={t.menuDrawerTitle}
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-[66vw] min-w-[280px] max-w-[360px] h-full bg-white border-r border-sky-100 shadow-2xl flex flex-col justify-between overflow-hidden touch-auto"
      >
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <div className="px-4 py-3.5 border-b border-sky-100 bg-gradient-to-r from-[#EFF8FE] to-white flex items-center justify-between gap-2 sticky top-0 z-10">
            <p className="font-display text-sm sm:text-base font-bold text-sky-950 truncate">
              {t.menuDrawerTitle}
            </p>
            <BackReturnButton compact label={t.backBtn} onClick={onClose} />
          </div>

          {customerName && (
            <div className="px-4 py-3.5 border-b border-sky-50 bg-white flex items-center gap-3">
              <div className="relative shrink-0">
                <div
                  style={
                    customerAvatarFrameColor && customerAvatarFrameColor !== 'none'
                      ? { borderColor: customerAvatarFrameColor }
                      : undefined
                  }
                  className={`w-11 h-11 aspect-square rounded-xl transition-all ${
                    customerAvatarFrameColor && customerAvatarFrameColor !== 'none'
                      ? `border-[2.5px] p-[1.5px] bg-white ${
                          customerAvatarFrameColor === '#FFFFFF'
                            ? 'ring-1 ring-slate-200'
                            : ''
                        }`
                      : 'border border-sky-200 bg-sky-50'
                  }`}
                >
                  <div className="w-full h-full rounded-[8px] overflow-hidden bg-sky-50 flex items-center justify-center text-sky-600">
                    {customerAvatarUrl ? (
                      <img
                        src={customerAvatarUrl}
                        alt={customerName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                  </div>
                </div>
                <span
                  title={isKycVerified ? 'ຢືນຢັນສຳເລັດ' : 'ຍັງບໍ່ຢືນຢັນຕົວຕົນ'}
                  className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white shadow-xs ${
                    isKycVerified ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {customerName}
                </p>
                {customerPhone && (
                  <p className="text-[11px] font-mono-tabular text-slate-500 mt-0.5 truncate">
                    {customerPhone}
                  </p>
                )}
                {isKycVerified && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>ຢືນຢັນສຳເລັດ</span>
                  </span>
                )}
              </div>
            </div>
          )}

          <nav className="p-2.5 space-y-1" aria-label={t.menuDrawerTitle}>
            {/* 1. Profile */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('profile');
              }}
              className="w-full px-3 py-3 rounded-xl flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-slate-800 hover:bg-sky-50 hover:text-sky-800 transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <User className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="truncate">{t.menuProfile}</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {/* 2. Store Credit (ຍອດສະສົມ) — directly below Profile */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('credit');
              }}
              className="w-full px-3 py-3 rounded-xl flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-slate-800 hover:bg-emerald-50/70 hover:text-emerald-900 transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-white border border-emerald-200 p-0.5 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                  <img
                    src={LOGO_STORE_CREDIT_URL}
                    alt="ຍອດສະສົມ"
                    className="w-full h-full object-contain"
                  />
                </span>
                <span className="truncate">ຍອດສະສົມ</span>
              </span>
              <span className="flex items-center gap-1.5 shrink-0">
                {storeCreditBalance > 0 && (
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold font-mono-tabular">
                    {formatPrice(storeCreditBalance)}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </span>
            </button>

            {/* 3. Discount Vouchers (ບັດສ່ວນຫຼຸດ) — directly below ຍອດສະສົມ */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('vouchers');
              }}
              className="w-full px-3 py-3 rounded-xl flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-slate-800 hover:bg-rose-50/70 hover:text-rose-900 transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-white border border-rose-200 p-0.5 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                  <img
                    src={LOGO_VOUCHER_URL}
                    alt="ບັດສ່ວນຫຼຸດ"
                    className="w-full h-full object-contain"
                  />
                </span>
                <span className="truncate">ບັດສ່ວນຫຼຸດ</span>
              </span>
              <span className="flex items-center gap-1.5 shrink-0">
                {savedVoucherCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold font-mono-tabular">
                    {savedVoucherCount}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </span>
            </button>

            {/* 4. Notifications */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('notifications');
              }}
              className="w-full px-3 py-3 rounded-xl flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-slate-800 hover:bg-sky-50 hover:text-sky-800 transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Bell className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="truncate">{t.menuNotifications}</span>
              </span>
              <span className="flex items-center gap-1.5 shrink-0">
                {notificationCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold font-mono-tabular">
                    {notificationCount}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </span>
            </button>

            {/* 5. Support */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('support');
              }}
              className="w-full px-3 py-3 rounded-xl flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-slate-800 hover:bg-sky-50 hover:text-sky-800 transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Headphones className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="truncate">{t.menuSupport}</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {/* 6. Language & Currency */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('language');
              }}
              className="w-full px-3 py-3 rounded-xl flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-slate-800 hover:bg-sky-50 hover:text-sky-800 transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Globe className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="truncate">{t.menuChangeLanguage}</span>
              </span>
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-700 shrink-0">
                <span>
                  {LANGUAGE_OPTIONS.find((l) => l.code === language)?.flag}
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 font-mono-tabular text-[10px]">
                  {currencyOption.symbol} {currency}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </span>
            </button>

            {/* 7. Terms */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('terms');
              }}
              className="w-full px-3 py-3 rounded-xl flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-slate-800 hover:bg-sky-50 hover:text-sky-800 transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="truncate">{t.menuTerms}</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {/* 8. Shop Registration (ສະໝັກຮ້ານຄ້າ) — directly below ເງື່ອນໄຂການໃຫ້ບໍລິການ */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('shop_registration');
              }}
              className="w-full px-3 py-3 rounded-xl flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-bold text-sky-900 bg-sky-50/70 hover:bg-sky-100/80 border border-sky-200/80 transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Store className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="truncate">ສະໝັກຮ້ານຄ້າ</span>
              </span>
              <span className="flex items-center gap-1.5 shrink-0">
                {shopApplicationStatus === 'pending' && (
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                    ລໍຖ້າອະນຸມັດ
                  </span>
                )}
                {shopApplicationStatus === 'rejected' && (
                  <span className="px-1.5 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-bold animate-pulse">
                    ແກ້ໄຂ
                  </span>
                )}
                {shopApplicationStatus === 'approved' && (
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    ອະນຸມັດແລ້ວ
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-sky-500" />
              </span>
            </button>

            <div className="my-1.5 border-t border-sky-100 pt-1.5 space-y-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSwitchAccount();
                }}
                className="w-full px-3 py-3 rounded-xl flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-sky-900 hover:bg-sky-50 transition-colors"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ArrowLeftRight className="w-4 h-4 text-sky-600 shrink-0" />
                  <span className="truncate">{t.menuSwitchAccount}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="w-full px-3 py-3 rounded-xl flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-rose-700 hover:bg-rose-50 transition-colors"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <LogOut className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="truncate">{t.menuLogout}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-rose-300 shrink-0" />
              </button>
            </div>
          </nav>
        </div>
      </aside>
    </div>
  );
};
