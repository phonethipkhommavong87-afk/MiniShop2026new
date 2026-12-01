import React from 'react';

export const PromoCollectionLogo: React.FC<{ className?: string }> = ({
  className = 'w-11 h-11',
}) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="promoGrad" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FFF1F2" />
        <stop offset="1" stopColor="#FFE4E6" />
      </linearGradient>
      <linearGradient id="promoTag" x1="12" y1="12" x2="36" y2="36" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F43F5E" />
        <stop offset="1" stopColor="#E11D48" />
      </linearGradient>
    </defs>
    <circle cx="24" cy="24" r="22" fill="url(#promoGrad)" stroke="#FECDD3" strokeWidth="1.5" />
    <path
      d="M14 17.5A3.5 3.5 0 0 1 17.5 14h6.8a3 3 0 0 1 2.1.9l9.7 9.7a2.8 2.8 0 0 1 0 4l-7.5 7.5a2.8 2.8 0 0 1-4 0l-9.7-9.7a3 3 0 0 1-.9-2.1v-6.8Z"
      fill="url(#promoTag)"
    />
    <circle cx="19.5" cy="19.5" r="2" fill="#FFFFFF" />
    <circle cx="25" cy="24.2" r="1.4" fill="#FFFFFF" />
    <circle cx="29.5" cy="28.7" r="1.4" fill="#FFFFFF" />
    <path
      d="m30 23.7-5.5 5.5"
      stroke="#FFFFFF"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M35.5 11.5 36.4 13.6 38.5 14.5 36.4 15.4 35.5 17.5 34.6 15.4 32.5 14.5 34.6 13.6 35.5 11.5Z"
      fill="#FB7185"
    />
  </svg>
);

export const BestSellerCollectionLogo: React.FC<{ className?: string }> = ({
  className = 'w-11 h-11',
}) => (
  <span
    className={`inline-flex items-center justify-center rounded-xl bg-white/95 border border-white/95 shadow-[0_6px_14px_-4px_rgba(220,38,38,0.28),inset_0_1px_1px_rgba(255,255,255,0.95)] overflow-hidden p-0.5 ${className}`}
  >
    <img
      src="/assets/aistudio/3dc4c89389ee2f2bb4c859675e71fad0_53a8c697.jpg"
      alt="ສິນຄ້າຍອດຂາຍດີ"
      className="w-full h-full object-contain scale-[1.08] mix-blend-multiply"
      draggable={false}
    />
  </span>
);

export const TrendingCollectionLogo: React.FC<{ className?: string }> = ({
  className = 'w-11 h-11',
}) => (
  <span
    className={`inline-flex items-center justify-center rounded-xl bg-white/95 border border-white/95 shadow-[0_6px_14px_-4px_rgba(239,68,68,0.3),inset_0_1px_1px_rgba(255,255,255,0.95)] overflow-hidden ${className}`}
  >
    <img
      src="/assets/aistudio/360_F_2097543746_fDKAGqRBBYgcNMdSyXD4tvIoIWrYBkDx_b4f52605.jpg"
      alt="ສິນຄ້າຍອດຮິດ"
      className="w-full h-full object-cover scale-[1.45] mix-blend-multiply"
      draggable={false}
    />
  </span>
);

export const NewArrivalCollectionLogo: React.FC<{ className?: string }> = ({
  className = 'w-11 h-11',
}) => (
  <span
    className={`inline-flex items-center justify-center rounded-xl bg-white/95 border border-white/95 shadow-[0_6px_14px_-4px_rgba(225,29,72,0.28),inset_0_1px_1px_rgba(255,255,255,0.95)] overflow-hidden p-0.5 ${className}`}
  >
    <img
      src="/assets/aistudio/images__1__c57bd503.jpg"
      alt="ສິນຄ້າໃໝ່"
      className="w-full h-full object-contain scale-[1.12] mix-blend-multiply"
      draggable={false}
    />
  </span>
);
