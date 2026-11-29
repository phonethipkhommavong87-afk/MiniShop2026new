import React from 'react';
import { ArrowLeft, Home } from 'lucide-react';
import { AppLanguage } from '../types/shop';

interface PageNavBarProps {
  onBack: () => void;
  onGoHome?: () => void;
  language?: AppLanguage;
  compact?: boolean;
  className?: string;
}

const LABELS: Record<AppLanguage, { backOnce: string; goHome: string }> = {
  th: {
    backOnce: 'ย้อนกลับ 1 ครั้ง',
    goHome: 'กลับหน้าหลักของเมนูสินค้า',
  },
  lo: {
    backOnce: 'ຍ້ອນກັບ 1 ຄັ້ງ',
    goHome: 'ກັບໜ້າຫຼັກເມນູສິນຄ້າ',
  },
  en: {
    backOnce: 'Back 1 Step',
    goHome: 'Product Home',
  },
  zh: {
    backOnce: '返回上一步',
    goHome: '返回商品首页',
  },
};

export const PageNavBar: React.FC<PageNavBarProps> = ({
  onBack,
  onGoHome,
  language = 'th',
  compact = false,
  className = '',
}) => {
  const copy = LABELS[language] || LABELS.th;
  const homeHandler = onGoHome || onBack;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={onBack}
        className={`inline-flex items-center justify-center gap-1.5 font-semibold text-sky-900 bg-white hover:bg-sky-50 border border-sky-200 hover:border-sky-300 shadow-xs transition-all whitespace-nowrap shrink-0 active:scale-[0.98] ${
          compact
            ? 'px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs'
            : 'px-3.5 py-2 rounded-xl text-xs sm:text-sm'
        }`}
      >
        <ArrowLeft className="w-3.5 h-3.5 text-sky-600 shrink-0" />
        <span>{copy.backOnce}</span>
      </button>

      <button
        type="button"
        onClick={homeHandler}
        className={`inline-flex items-center justify-center gap-1.5 font-bold text-white bg-gradient-to-r from-sky-600 to-cyan-500 hover:from-sky-700 hover:to-cyan-600 shadow-xs transition-all whitespace-nowrap shrink-0 active:scale-[0.98] ${
          compact
            ? 'px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs'
            : 'px-3.5 py-2 rounded-xl text-xs sm:text-sm'
        }`}
      >
        <Home className="w-3.5 h-3.5 shrink-0" />
        <span>{copy.goHome}</span>
      </button>
    </div>
  );
};
