import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  Globe,
  LogOut,
  Moon,
  RefreshCw,
  Settings,
  Sun,
} from 'lucide-react';
import { AppLanguage } from '../types/shop';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { useCurrency } from '../context/CurrencyContext';
import { PageNavBar } from './PageNavBar';

export type AppThemeMode = 'light' | 'dark';

interface SettingsViewProps {
  language: AppLanguage;
  themeMode: AppThemeMode;
  onConfirmThemeMode: (mode: AppThemeMode) => void;
  onOpenLanguageCurrency: () => void;
  onSwitchAccount: () => void;
  onLogout: () => void;
  onBack: () => void;
  onGoHome: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  language,
  themeMode,
  onConfirmThemeMode,
  onOpenLanguageCurrency,
  onSwitchAccount,
  onLogout,
  onBack,
  onGoHome,
}) => {
  const { currency, currencyOption } = useCurrency();
  const [draftTheme, setDraftTheme] = useState<AppThemeMode>(themeMode);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraftTheme(themeMode);
  }, [themeMode]);

  const currentLang = LANGUAGE_OPTIONS.find((l) => l.code === language);

  const handleConfirmTheme = () => {
    onConfirmThemeMode(draftTheme);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0A2540]">
              ການຕັ້ງຄ່າ
            </h1>
            <p className="text-xs text-slate-600">
              ປັບໂໝດໜ້າຈໍ, ພາສາ ແລະ ສະກຸນເງິນ, ສະຫຼັບບັນຊີ ແລະ ອອກຈາກລະບົບ
            </p>
          </div>
        </div>
        <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
      </div>

      {/* 1. Screen Theme Mode Switcher (Dark Mode / Light Mode with Confirm button) */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-extrabold text-[#0A2540] flex items-center gap-2">
              {themeMode === 'dark' ? (
                <Moon className="w-4 h-4 text-indigo-500" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
              <span>ປັບໂໝດໜ້າຈໍ (ໂໝດມືດ / ໂໝດສະຫວ່າງ)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ເລືອກໂໝດໜ້າຈໍທີ່ຕ້ອງການ ແລ້ວກົດ &ldquo;ຢືນຢັນປ່ຽນໂໝດໜ້າຈໍ&rdquo; ເພື່ອປ່ຽນສີໜ້າເວັບທັນທີ
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-[11px] font-extrabold text-sky-800">
            ປັດຈຸບັນ: {themeMode === 'dark' ? 'ໂໝດມືດ' : 'ໂໝດສະຫວ່າງ'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            data-theme-option="light"
            onClick={() => setDraftTheme('light')}
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3.5 ${
              draftTheme === 'light'
                ? 'border-sky-600 bg-sky-50/90 ring-2 ring-sky-200 shadow-sm'
                : 'border-slate-200 bg-white hover:border-sky-300'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-400 text-white flex items-center justify-center shadow-sm shrink-0">
              <Sun className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-slate-900">
                ໂໝດສະຫວ່າງ
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                ພື້ນຫຼັງສີຟ້າ-ຂາວສົດໃສ ອ່ານງ່າຍໃນເວລາກາງເວັນ
              </p>
            </div>
            {draftTheme === 'light' && (
              <span className="w-6 h-6 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
          </button>

          <button
            type="button"
            data-theme-option="dark"
            onClick={() => setDraftTheme('dark')}
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3.5 ${
              draftTheme === 'dark'
                ? 'border-indigo-500 bg-slate-900 text-white ring-2 ring-indigo-300 shadow-sm'
                : 'border-slate-200 bg-slate-900/90 text-slate-100 hover:border-indigo-400'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 via-slate-800 to-sky-600 text-cyan-200 flex items-center justify-center shadow-sm shrink-0">
              <Moon className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-white">ໂໝດມືດ</p>
              <p className="text-[11px] text-slate-300 mt-0.5">
                ພື້ນຫຼັງສີເຂັ້ມ ສະບາຍຕາໃນເວລາກາງຄືນ
              </p>
            </div>
            {draftTheme === 'dark' && (
              <span className="w-6 h-6 rounded-full bg-indigo-500 text-white flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {savedNotice ? (
            <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>
                ປ່ຽນເປັນ{themeMode === 'dark' ? 'ໂໝດມືດ' : 'ໂໝດສະຫວ່າງ'}ສຳເລັດແລ້ວ!
              </span>
            </span>
          ) : (
            <span className="text-[11px] text-slate-500">
              ກົດປຸ່ມຢືນຢັນເພື່ອນຳໃຊ້ໂໝດໜ້າຈໍທີ່ເລືອກ
            </span>
          )}
          <button
            type="button"
            data-confirm-theme-btn="true"
            onClick={handleConfirmTheme}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl btn-3d-blue text-xs font-extrabold cursor-pointer active:scale-[0.98]"
          >
            <Check className="w-4 h-4" />
            <span>ຢືນຢັນປ່ຽນໂໝດໜ້າຈໍ</span>
          </button>
        </div>
      </div>

      {/* 2. Language & Currency, Switch Account, Logout (Moved inside Settings) */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-2.5">
        <button
          type="button"
          onClick={onOpenLanguageCurrency}
          className="w-full p-4 rounded-2xl bg-white/85 hover:bg-white border border-sky-100 hover:border-sky-300 flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#0A2540]">
                ປ່ຽນພາສາ ແລະ ສະກຸນເງິນ
              </p>
              <p className="text-xs text-slate-500 truncate">
                {currentLang?.nativeLabel || 'ພາສາລາວ'} · {currencyOption.symbol}{' '}
                {currency}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-sky-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onSwitchAccount}
          className="w-full p-4 rounded-2xl bg-white/85 hover:bg-white border border-sky-100 hover:border-sky-300 flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#0A2540]">
                ສະຫຼັບບັນຊີ
              </p>
              <p className="text-xs text-slate-500 truncate">
                ປ່ຽນໄປໃຊ້ບັນຊີລູກຄ້າອື່ນ ຫຼື ລົງທະບຽນບັນຊີໃໝ່
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-indigo-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="w-full p-4 rounded-2xl bg-rose-50/90 hover:bg-rose-100/90 border border-rose-200 flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
              <LogOut className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-rose-700">
                ອອກຈາກລະບົບ
              </p>
              <p className="text-xs text-rose-600/80 truncate">
                ອອກຈາກບັນຊີປັດຈຸບັນຢ່າງປອດໄພ
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-rose-500 shrink-0" />
        </button>
      </div>
    </div>
  );
};
