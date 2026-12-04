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

const SETTINGS_I18N: Record<
  AppLanguage,
  {
    title: string;
    subtitle: string;
    screenMode: string;
    screenModeHint: string;
    usingLabel: string;
    lightMode: string;
    lightModeDesc: string;
    darkMode: string;
    darkModeDesc: string;
    switchedTo: (modeLabel: string) => string;
    photoColorsNotice: string;
    saveScreenMode: string;
    languageAndCurrency: string;
    switchAccount: string;
    switchAccountDesc: string;
    logout: string;
    logoutDesc: string;
  }
> = {
  lo: {
    title: 'ການຕັ້ງຄ່າ',
    subtitle: 'ຈັດການໜ້າຈໍ, ພາສາ ແລະ ບັນຊີຂອງທ່ານ',
    screenMode: 'ໂໝດໜ້າຈໍ',
    screenModeHint: 'ເລືອກສີພື້ນຫຼັງທີ່ສະບາຍຕາແລ້ວກົດບັນທຶກ',
    usingLabel: 'ກຳລັງໃຊ້',
    lightMode: 'ໂໝດສະຫວ່າງ',
    lightModeDesc: 'ໂທນຂາວ-ຟ້າ ອ່ານຊັດເຈນຕອນກາງເວັນ',
    darkMode: 'ໂໝດມືດ',
    darkModeDesc: 'ໂທນເຂັ້ມ ຫຼຸດແສງແຍງຕາຕອນກາງຄືນ',
    switchedTo: (m) => `ປ່ຽນເປັນ${m}ແລ້ວ`,
    photoColorsNotice: 'ຮູບພາບສິນຄ້າຈະຍັງຄົງສີສົດໃສຕາມເດີມໃນທັງ 2 ໂໝດ',
    saveScreenMode: 'ບັນທຶກໂໝດໜ້າຈໍ',
    languageAndCurrency: 'ພາສາ ແລະ ສະກຸນເງິນ',
    switchAccount: 'ສະຫຼັບບັນຊີ',
    switchAccountDesc: 'ເຂົ້າໃຊ້ບັນຊີອື່ນ ຫຼື ສະໝັກໃໝ່',
    logout: 'ອອກຈາກລະບົບ',
    logoutDesc: 'ອອກຈາກບັນຊີໃນເຄື່ອງນີ້',
  },
  th: {
    title: 'การตั้งค่า',
    subtitle: 'จัดการหน้าจอ ภาษา และบัญชีของคุณ',
    screenMode: 'โหมดหน้าจอ',
    screenModeHint: 'เลือกสีพื้นหลังที่สบายตาแล้วกดบันทึก',
    usingLabel: 'กำลังใช้',
    lightMode: 'โหมดสว่าง',
    lightModeDesc: 'โทนขาว-ฟ้า อ่านชัดเจนในเวลากลางวัน',
    darkMode: 'โหมดมืด',
    darkModeDesc: 'โทนเข้ม ลดแสงจ้าในเวลากลางคืน',
    switchedTo: (m) => `เปลี่ยนเป็น${m}แล้ว`,
    photoColorsNotice: 'รูปสินค้าจะยังคงสีสันสดใสเหมือนเดิมในทั้ง 2 โหมด',
    saveScreenMode: 'บันทึกโหมดหน้าจอ',
    languageAndCurrency: 'ภาษาและสกุลเงิน',
    switchAccount: 'สลับบัญชี',
    switchAccountDesc: 'เข้าใช้งานบัญชีอื่นหรือสมัครใหม่',
    logout: 'ออกจากระบบ',
    logoutDesc: 'ออกจากบัญชีบนอุปกรณ์นี้',
  },
  en: {
    title: 'Settings',
    subtitle: 'Manage display, language, and account preferences',
    screenMode: 'Display Mode',
    screenModeHint: 'Choose a comfortable theme and tap Save',
    usingLabel: 'Active',
    lightMode: 'Light Mode',
    lightModeDesc: 'Clean white & sky palette for daytime reading',
    darkMode: 'Dark Mode',
    darkModeDesc: 'Deep dark theme to reduce eye strain at night',
    switchedTo: (m) => `Switched to ${m}`,
    photoColorsNotice: 'Product photos remain vivid and true-to-color in both modes',
    saveScreenMode: 'Save Display Mode',
    languageAndCurrency: 'Language & Currency',
    switchAccount: 'Switch Account',
    switchAccountDesc: 'Sign in with another account or register',
    logout: 'Sign Out',
    logoutDesc: 'Sign out of your account on this device',
  },
  zh: {
    title: '设置',
    subtitle: '管理显示模式、语言与账户偏好',
    screenMode: '显示模式',
    screenModeHint: '选择舒适的界面主题并点击保存',
    usingLabel: '当前使用',
    lightMode: '浅色模式',
    lightModeDesc: '清爽白蓝风格，适合白天浏览',
    darkMode: '深色模式',
    darkModeDesc: '深色护眼风格，适合夜间使用',
    switchedTo: (m) => `已切换至${m}`,
    photoColorsNotice: '商品图片在两种模式下均保持原有色彩',
    saveScreenMode: '保存显示模式',
    languageAndCurrency: '语言与货币',
    switchAccount: '切换账户',
    switchAccountDesc: '登录其他账户或注册新账户',
    logout: '退出登录',
    logoutDesc: '退出当前设备上的登录状态',
  },
};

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

  const s = SETTINGS_I18N[language] || SETTINGS_I18N.lo;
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
              {s.title}
            </h1>
            <p className="text-xs text-slate-600">{s.subtitle}</p>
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
              <span>{s.screenMode}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{s.screenModeHint}</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-[11px] font-extrabold text-sky-800">
            {s.usingLabel}: {themeMode === 'dark' ? s.darkMode : s.lightMode}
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
                {s.lightMode}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {s.lightModeDesc}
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
              <p className="text-sm font-extrabold text-white">{s.darkMode}</p>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {s.darkModeDesc}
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
                {s.switchedTo(themeMode === 'dark' ? s.darkMode : s.lightMode)}
              </span>
            </span>
          ) : (
            <span className="text-[11px] text-slate-500">
              {s.photoColorsNotice}
            </span>
          )}
          <button
            type="button"
            data-confirm-theme-btn="true"
            onClick={handleConfirmTheme}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl btn-3d-blue text-xs font-extrabold cursor-pointer active:scale-[0.98]"
          >
            <Check className="w-4 h-4" />
            <span>{s.saveScreenMode}</span>
          </button>
        </div>
      </div>

      {/* 2. Language & Currency, Switch Account, Logout */}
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
                {s.languageAndCurrency}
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
                {s.switchAccount}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {s.switchAccountDesc}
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
                {s.logout}
              </p>
              <p className="text-xs text-rose-600/80 truncate">
                {s.logoutDesc}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-rose-500 shrink-0" />
        </button>
      </div>
    </div>
  );
};
