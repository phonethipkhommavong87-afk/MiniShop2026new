import React from 'react';
import {
  User,
  ChevronRight,
  CornerUpLeft,
  Check,
} from 'lucide-react';
import { AppLanguage } from '../types/shop';
import { LANGUAGE_OPTIONS, TRANSLATIONS } from '../i18n/translations';
import { useCurrency } from '../context/CurrencyContext';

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

/* -------------------------------------------------------------------------- */
/* Bespoke 3D Glossy Volumetric Icons inside Glowing Frosted-Glass Containers */
/* -------------------------------------------------------------------------- */

const IconMedallion: React.FC<{
  tone: 'blue' | 'emerald' | 'rose' | 'cyan' | 'indigo' | 'shop';
  shape?: 'squircle' | 'circle';
  children: React.ReactNode;
}> = ({ tone, shape = 'squircle', children }) => {
  const styles: Record<string, string> = {
    blue: 'bg-gradient-to-br from-white/92 via-[#E2F1FF]/85 to-[#BBDFFF]/82 border-white/95 shadow-[0_8px_18px_-4px_rgba(37,99,235,0.36),0_0_14px_-2px_rgba(96,165,250,0.45),inset_0_2px_4px_rgba(255,255,255,0.98)]',
    emerald:
      'bg-gradient-to-br from-white/92 via-[#E4FAEE]/88 to-[#B5F0CE]/82 border-white/95 shadow-[0_8px_18px_-4px_rgba(16,185,129,0.34),0_0_14px_-2px_rgba(52,211,153,0.42),inset_0_2px_4px_rgba(255,255,255,0.98)]',
    rose: 'bg-gradient-to-br from-white/92 via-[#FFE9E9]/88 to-[#FFC7CC]/82 border-white/95 shadow-[0_8px_18px_-4px_rgba(244,63,94,0.34),0_0_14px_-2px_rgba(251,113,133,0.42),inset_0_2px_4px_rgba(255,255,255,0.98)]',
    cyan: 'bg-gradient-to-br from-white/92 via-[#DFF6FF]/88 to-[#B2E6FF]/82 border-white/95 shadow-[0_8px_18px_-4px_rgba(2,132,199,0.36),0_0_14px_-2px_rgba(56,189,248,0.45),inset_0_2px_4px_rgba(255,255,255,0.98)]',
    indigo:
      'bg-gradient-to-br from-white/92 via-[#E6EEFF]/88 to-[#C0D6FF]/82 border-white/95 shadow-[0_8px_18px_-4px_rgba(29,78,216,0.34),0_0_14px_-2px_rgba(96,165,250,0.42),inset_0_2px_4px_rgba(255,255,255,0.98)]',
    shop: 'bg-gradient-to-br from-white/96 via-[#DFF2FF]/90 to-[#AEDBFF]/85 border-white shadow-[0_8px_20px_-4px_rgba(2,132,199,0.46),0_0_16px_-2px_rgba(56,189,248,0.55),inset_0_2px_4px_rgba(255,255,255,1)]',
  };

  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-[14px]';

  return (
    <span
      className={`relative w-10 h-10 ${radiusClass} border md:backdrop-blur-md flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.07] ${styles[tone]}`}
    >
      {/* Top glossy glass reflection */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-1.5 top-0.5 h-3 ${
          shape === 'circle' ? 'rounded-full' : 'rounded-full'
        } bg-gradient-to-b from-white/90 to-transparent`}
      />
      <span className="relative z-10 flex items-center justify-center">
        {children}
      </span>
    </span>
  );
};

/* 1. Profile (ໂປຣໄຟລ໌) — Glossy 3D vibrant blue bust silhouette */
const Profile3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[24px] h-[24px] drop-shadow-[0_3px_4px_rgba(29,78,216,0.4)]" aria-hidden="true">
    <defs>
      <radialGradient id="profHead3d" cx="35%" cy="28%" r="70%">
        <stop offset="0%" stopColor="#93C5FD" />
        <stop offset="45%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </radialGradient>
      <linearGradient id="profBody3d" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="48%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
    </defs>
    {/* Subtle 3D halo ring echoing blue-circle user motif */}
    <circle cx="16" cy="16" r="12.6" fill="#DBEAFE" opacity="0.45" />
    <circle cx="16" cy="10.8" r="5.3" fill="url(#profHead3d)" />
    <ellipse cx="14.2" cy="8.7" rx="2.1" ry="1.2" transform="rotate(-20 14.2 8.7)" fill="#FFFFFF" opacity="0.58" />
    <path
      d="M6.4 25.2C6.4 20.1 10.6 17.2 16 17.2C21.4 17.2 25.6 20.1 25.6 25.2C25.6 26.6 24.4 27.6 22.8 27.6H9.2C7.6 27.6 6.4 26.6 6.4 25.2Z"
      fill="url(#profBody3d)"
    />
    <path
      d="M10.4 20.2C12 19.1 14 18.6 16 18.6C17.6 18.6 19.2 18.9 20.5 19.5"
      stroke="#FFFFFF"
      strokeWidth="1.35"
      strokeLinecap="round"
      opacity="0.5"
      fill="none"
    />
  </svg>
);

/* 2. Accumulated Balance (ຍອດສະສົມ) — Clean 3D emerald banknote with crisp '₭' Lao Kip symbol */
const Credit3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[25px] h-[25px] drop-shadow-[0_3px_5px_rgba(4,120,87,0.42)]" aria-hidden="true">
    <defs>
      <linearGradient id="kipBackNote" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#A7F3D0" />
        <stop offset="100%" stopColor="#10B981" />
      </linearGradient>
      <linearGradient id="kipFrontNote" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#4ADE80" />
        <stop offset="50%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
      <radialGradient id="kipCenterSeal" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#059669" />
        <stop offset="100%" stopColor="#064E3B" />
      </radialGradient>
    </defs>
    {/* Stacked back note for volumetric 3D depth */}
    <rect
      x="4.5"
      y="7.5"
      width="23"
      height="14.2"
      rx="3.4"
      transform="rotate(-9 16 14.5)"
      fill="url(#kipBackNote)"
      opacity="0.78"
    />
    {/* Main emerald-green 3D banknote */}
    <rect x="3.5" y="9.5" width="25" height="15.5" rx="3.4" fill="url(#kipFrontNote)" />
    {/* Inner ornamental border with corner arcs (matching uploaded banknote) */}
    <rect
      x="5.6"
      y="11.5"
      width="20.8"
      height="11.5"
      rx="2"
      fill="none"
      stroke="#DCFCE7"
      strokeWidth="1"
      opacity="0.75"
    />
    {/* Glossy top sheen */}
    <path d="M6.2 10.9H25.2" stroke="#FFFFFF" strokeWidth="1.25" strokeLinecap="round" opacity="0.55" />
    {/* Center emerald medallion with glowing white '₭' symbol */}
    <circle cx="16" cy="17.25" r="4.8" fill="url(#kipCenterSeal)" opacity="0.88" />
    {/* Crisp Kip '₭' vector glyph */}
    <g stroke="#FFFFFF" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M14.3 14.4V20.1" />
      <path d="M18.3 14.4L14.6 17.25L18.4 20.1" />
      <path d="M12.9 17.25H19.1" strokeWidth="1.25" />
    </g>
  </svg>
);

/* 3. Discount Vouchers (ບັດສ່ວນຫຼຸດ) — Volumetric 3D glossy voucher ticket with '%' */
const Voucher3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[24px] h-[24px] drop-shadow-[0_3px_5px_rgba(225,29,72,0.42)]" aria-hidden="true">
    <defs>
      <linearGradient id="couponGrad3d" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="48%" stopColor="#F43F5E" />
        <stop offset="100%" stopColor="#BE123C" />
      </linearGradient>
      <linearGradient id="couponWarm3d" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FDBA74" />
        <stop offset="100%" stopColor="#F97316" />
      </linearGradient>
    </defs>
    <rect
      x="6"
      y="6.5"
      width="20"
      height="13.5"
      rx="3"
      transform="rotate(-9 16 13)"
      fill="url(#couponWarm3d)"
      opacity="0.78"
    />
    <path
      d="M4.5 11C4.5 9.6 5.6 8.5 7 8.5H25C26.4 8.5 27.5 9.6 27.5 11V14.2C26.2 14.4 25.3 15.4 25.3 16.7C25.3 18 26.2 19 27.5 19.2V22.5C27.5 23.9 26.4 25 25 25H7C5.6 25 4.5 23.9 4.5 22.5V19.2C5.8 19 6.7 18 6.7 16.7C6.7 15.4 5.8 14.4 4.5 14.2V11Z"
      fill="url(#couponGrad3d)"
    />
    <path d="M7.5 10.2H24.5" stroke="#FFFFFF" strokeWidth="1.25" strokeLinecap="round" opacity="0.52" />
    <circle cx="12.8" cy="14.2" r="1.7" fill="#FFFFFF" />
    <circle cx="19.2" cy="19.4" r="1.7" fill="#FFFFFF" />
    <path d="M19.5 13.4L12.5 20.2" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

/* 4. Notifications (ການແຈ້ງເຕືອນ) — 3D glossy blue/cyan bell matching uploaded bell silhouette + red dot */
const Bell3DIcon: React.FC<{ hasAlert?: boolean }> = ({ hasAlert }) => (
  <svg viewBox="0 0 32 32" className="w-[24px] h-[24px] drop-shadow-[0_3px_5px_rgba(2,132,199,0.45)]" aria-hidden="true">
    <defs>
      <linearGradient id="bellMetal3d" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#7DD3FC" />
        <stop offset="45%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient id="bellRim3d" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
      <radialGradient id="bellRedDot" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#FDA4AF" />
        <stop offset="45%" stopColor="#F43F5E" />
        <stop offset="100%" stopColor="#BE123C" />
      </radialGradient>
    </defs>
    {/* Top loop matching uploaded bell */}
    <path
      d="M13.6 7.5C13.6 6.1 14.7 5 16 5C17.3 5 18.4 6.1 18.4 7.5"
      stroke="url(#bellRim3d)"
      strokeWidth="2.1"
      strokeLinecap="round"
      fill="none"
    />
    {/* Clapper underneath */}
    <path
      d="M12.6 24C13.1 25.9 14.4 27 16 27C17.6 27 18.9 25.9 19.4 24Z"
      fill="url(#bellRim3d)"
    />
    {/* Main bell dome */}
    <path
      d="M16 6.8C11.2 6.8 8.6 10.1 8.6 14.6V19H23.4V14.6C23.4 10.1 20.8 6.8 16 6.8Z"
      fill="url(#bellMetal3d)"
    />
    {/* Lower flared lip separated by subtle highlight seam (matching uploaded icon) */}
    <path
      d="M8.5 19.7H23.5L25.4 22.1C26 22.9 25.4 24 24.4 24H7.6C6.6 24 6 22.9 6.6 22.1L8.5 19.7Z"
      fill="url(#bellMetal3d)"
    />
    {/* Luminous horizontal band highlight */}
    <path d="M8.8 19.35H23.2" stroke="#E0F2FE" strokeWidth="1" opacity="0.85" />
    {/* Glossy specular curve on bell */}
    <path
      d="M12.1 10.3C11.1 11.8 10.8 13.7 10.8 16.4"
      stroke="#FFFFFF"
      strokeWidth="1.65"
      strokeLinecap="round"
      opacity="0.6"
      fill="none"
    />
    {/* Glossy 3D red notification dot */}
    <circle
      cx="23.4"
      cy="9.2"
      r={hasAlert ? 3.5 : 3.1}
      fill="url(#bellRedDot)"
      stroke="#FFFFFF"
      strokeWidth="1.4"
    />
  </svg>
);

/* 5. Contact Service (ຕິດຕໍ່ສູນບໍລິການ) — Sleek 3D blue-and-cyan operator with headset & mic (matching uploaded icon, zero watermarks) */
const Headset3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[24px] h-[24px] drop-shadow-[0_3px_5px_rgba(2,132,199,0.42)]" aria-hidden="true">
    <defs>
      <linearGradient id="opBand3d" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#67E8F9" />
        <stop offset="50%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <radialGradient id="opHead3d" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#7DD3FC" />
        <stop offset="52%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </radialGradient>
      <linearGradient id="opShoulders3d" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="50%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
    </defs>
    {/* Operator shoulders (matching uploaded operator bust) */}
    <path
      d="M5.6 25.8C5.6 21.8 9.8 19.6 16 19.6C22.2 19.6 26.4 21.8 26.4 25.8C26.4 27.1 25.1 28 23.4 28H8.6C6.9 28 5.6 27.1 5.6 25.8Z"
      fill="url(#opShoulders3d)"
    />
    <path
      d="M10.2 21.9C11.9 21.1 13.9 20.8 16 20.8C17.8 20.8 19.5 21 21 21.6"
      stroke="#FFFFFF"
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity="0.48"
      fill="none"
    />
    {/* Operator head */}
    <ellipse cx="16" cy="12.5" rx="4.7" ry="5.5" fill="url(#opHead3d)" />
    <ellipse cx="14.4" cy="10.2" rx="1.6" ry="1" transform="rotate(-20 14.4 10.2)" fill="#FFFFFF" opacity="0.52" />
    {/* Headset headband arch */}
    <path
      d="M8.8 12.8V11.8C8.8 7.6 12 4.4 16 4.4C20 4.4 23.2 7.6 23.2 11.8V12.8"
      stroke="url(#opBand3d)"
      strokeWidth="2.3"
      strokeLinecap="round"
      fill="none"
    />
    {/* Left & right earcups */}
    <rect x="7" y="10.8" width="3.1" height="5.4" rx="1.55" fill="url(#opBand3d)" />
    <rect x="21.9" y="10.8" width="3.1" height="5.4" rx="1.55" fill="url(#opBand3d)" />
    {/* Curved mic boom extending from right earcup to chin */}
    <path
      d="M23.3 15.8C22.8 17.9 20.8 18.8 18.1 18.7"
      stroke="#38BDF8"
      strokeWidth="1.65"
      strokeLinecap="round"
      fill="none"
    />
    <circle cx="17.2" cy="18.6" r="1.45" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
  </svg>
);

/* 6. Language & Currency (ປ່ຽນພາສາ ແລະ ສະກຸນເງິນ) — 3D glossy blue-cyan globe with orbiting exchange arrows (matching uploaded globe icon) */
const Globe3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[24px] h-[24px] drop-shadow-[0_3px_5px_rgba(37,99,235,0.4)]" aria-hidden="true">
    <defs>
      <radialGradient id="globeSphere3d" cx="34%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#7DD3FC" />
        <stop offset="48%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </radialGradient>
      <linearGradient id="globeOrbit3d" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#2563EB" />
      </linearGradient>
    </defs>
    {/* Orbiting exchange arrows around globe (matching uploaded 16266525 icon) */}
    <path
      d="M16 3.2C22.4 3.2 27.7 8 28.6 14.2C29 17.2 28.2 20.2 26.6 22.6"
      fill="none"
      stroke="url(#globeOrbit3d)"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M25.6 19.6L26.2 23.2L29.6 22.2"
      fill="none"
      stroke="url(#globeOrbit3d)"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M16 28.8C9.6 28.8 4.3 24 3.4 17.8C3 14.8 3.8 11.8 5.4 9.4"
      fill="none"
      stroke="url(#globeOrbit3d)"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M6.4 12.4L5.8 8.8L2.4 9.8"
      fill="none"
      stroke="url(#globeOrbit3d)"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* 3D glossy globe sphere */}
    <circle cx="16" cy="16" r="8.8" fill="url(#globeSphere3d)" />
    <ellipse cx="16" cy="16" rx="4.2" ry="8.4" fill="none" stroke="#E0F2FE" strokeWidth="1.15" opacity="0.88" />
    <path d="M7.5 16H24.5" stroke="#E0F2FE" strokeWidth="1.15" opacity="0.88" />
    <path d="M9.4 12.2C11.8 13 20.2 13 22.6 12.2" stroke="#E0F2FE" strokeWidth="1" fill="none" opacity="0.72" />
    <path d="M9.4 19.8C11.8 19 20.2 19 22.6 19.8" stroke="#E0F2FE" strokeWidth="1" fill="none" opacity="0.72" />
    <ellipse cx="13" cy="11.4" rx="2.6" ry="1.3" transform="rotate(-25 13 11.4)" fill="#FFFFFF" opacity="0.45" />
  </svg>
);

/* 7. Terms of Service (ເງື່ອນໄຂການໃຫ້ບໍລິການ) — 3D layered royal-blue & white document with glowing lines */
const Terms3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[24px] h-[24px] drop-shadow-[0_3px_5px_rgba(29,78,216,0.4)]" aria-hidden="true">
    <defs>
      <linearGradient id="docBackLayer" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#93C5FD" />
        <stop offset="100%" stopColor="#3B82F6" />
      </linearGradient>
      <linearGradient id="docFrontLayer" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="48%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
    </defs>
    {/* Back offset layer for 3D stacked document depth */}
    <rect x="9.5" y="4.2" width="16.5" height="20.2" rx="3" fill="url(#docBackLayer)" opacity="0.72" />
    {/* Front royal-blue 3D sheet with folded white corner */}
    <path
      d="M8.2 6.8H18.4L23.6 12V25.2C23.6 26.7 22.4 27.8 20.9 27.8H8.2C6.7 27.8 5.5 26.7 5.5 25.2V9.4C5.5 7.9 6.7 6.8 8.2 6.8Z"
      fill="url(#docFrontLayer)"
    />
    {/* Crisp white folded corner */}
    <path d="M18.4 6.8V10.7C18.4 11.4 19 12 19.7 12H23.6L18.4 6.8Z" fill="#EFF6FF" />
    {/* Specular top edge */}
    <path d="M8.4 8.3H16.8" stroke="#FFFFFF" strokeWidth="1.15" strokeLinecap="round" opacity="0.55" />
    {/* Glowing white document lines */}
    <path d="M9.4 15.2H19.6" stroke="#FFFFFF" strokeWidth="1.85" strokeLinecap="round" opacity="0.96" />
    <path d="M9.4 19.1H19.6" stroke="#DBEAFE" strokeWidth="1.85" strokeLinecap="round" opacity="0.9" />
    <path d="M9.4 23H15.4" stroke="#BAE6FD" strokeWidth="1.85" strokeLinecap="round" opacity="0.88" />
  </svg>
);

/* 8. Apply for Shop (ສະໝັກຮ້ານຄ້າ) — Vibrant 3D blue storefront matching uploaded 4-scallop awning, left window & right door */
const Shop3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[24px] h-[24px] drop-shadow-[0_3px_5px_rgba(2,132,199,0.45)]" aria-hidden="true">
    <defs>
      <linearGradient id="shopAwning3d" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#67E8F9" />
        <stop offset="45%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient id="shopWall3d" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="55%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
    </defs>
    {/* Storefront building body with clean white window on left & doorway on right (matching uploaded avd437689ef3a02914ac1) */}
    <path
      d="M6.4 15.6H25.6V25.2C25.6 26.2 24.8 27 23.8 27H8.2C7.2 27 6.4 26.2 6.4 25.2V15.6Z"
      fill="url(#shopWall3d)"
    />
    {/* Left display window */}
    <rect x="8.8" y="18.2" width="6.8" height="4.8" rx="1" fill="#F0F9FF" />
    {/* Right doorway */}
    <rect x="18.4" y="18.2" width="4.8" height="7.6" rx="1" fill="#E0F2FE" />
    {/* Subtle white separation curve beneath awning */}
    <path
      d="M4.2 12.6L7.6 7.2C8 6.6 8.6 6.2 9.3 6.2H22.7C23.4 6.2 24 6.6 24.4 7.2L27.8 12.6C27.8 14.5 26.3 15.9 24.5 15.9C23.1 15.9 21.9 15.1 21.4 13.9C20.8 15.1 19.6 15.9 18.2 15.9C17.1 15.9 16.4 15.4 16 14.6C15.6 15.4 14.9 15.9 13.8 15.9C12.4 15.9 11.2 15.1 10.6 13.9C10.1 15.1 8.9 15.9 7.5 15.9C5.7 15.9 4.2 14.5 4.2 12.6Z"
      fill="url(#shopAwning3d)"
      stroke="#FFFFFF"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    {/* Glossy top highlight stripes */}
    <path d="M10.4 8L9.2 12.6" stroke="#FFFFFF" strokeWidth="1.35" strokeLinecap="round" opacity="0.58" />
    <path d="M16 8V12.6" stroke="#FFFFFF" strokeWidth="1.35" strokeLinecap="round" opacity="0.58" />
    <path d="M21.6 8L22.8 12.6" stroke="#FFFFFF" strokeWidth="1.35" strokeLinecap="round" opacity="0.58" />
  </svg>
);

/* 9. Switch Account (ການສະຫຼັບບັນຊີ) — 3D glossy royal-blue sweeping double-arrow swap icon (matching uploaded exchange-swap) */
const Swap3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[23px] h-[23px] drop-shadow-[0_3px_5px_rgba(29,78,216,0.42)]" aria-hidden="true">
    <defs>
      <linearGradient id="swapTop3d" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="50%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient id="swapBot3d" x1="100%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#1E40AF" />
      </linearGradient>
    </defs>
    {/* Upper sweeping curved arrow pointing up-right */}
    <path
      d="M7.2 19.2C5.2 14.6 7.1 8.8 12 6.8C13.6 6.1 15.2 6 16.5 6.1V4.4C16.5 3.7 17.3 3.3 17.9 3.7L22.5 7.4C23 7.8 23 8.5 22.5 8.9L17.9 12.5C17.3 12.9 16.5 12.5 16.5 11.8V10.1C13.3 10.1 10.1 12.4 8.9 16.1C8.6 17.2 8.4 18.2 8.4 19.1C8.4 19.7 7.5 19.8 7.2 19.2Z"
      fill="url(#swapTop3d)"
    />
    {/* Lower sweeping curved arrow pointing down-left */}
    <path
      d="M24.8 12.8C26.8 17.4 24.9 23.2 20 25.2C18.4 25.9 16.8 26 15.5 25.9V27.6C15.5 28.3 14.7 28.7 14.1 28.3L9.5 24.6C9 24.2 9 23.5 9.5 23.1L14.1 19.5C14.7 19.1 15.5 19.5 15.5 20.2V21.9C18.7 21.9 21.9 19.6 23.1 15.9C23.4 14.8 23.6 13.8 23.6 12.9C23.6 12.3 24.5 12.2 24.8 12.8Z"
      fill="url(#swapBot3d)"
    />
    {/* Subtle glossy rim highlights */}
    <path
      d="M9.8 10.2C11.4 8.3 13.7 7.5 16.2 7.5"
      stroke="#FFFFFF"
      strokeWidth="1.15"
      strokeLinecap="round"
      opacity="0.55"
      fill="none"
    />
    <path
      d="M22.2 21.8C20.6 23.7 18.3 24.5 15.8 24.5"
      stroke="#FFFFFF"
      strokeWidth="1.15"
      strokeLinecap="round"
      opacity="0.48"
      fill="none"
    />
  </svg>
);

/* 10. Logout (ອອກຈາກລະບົບ) — Glossy 3D red circle with crisp white exit door & left arrow (matching uploaded logout icon, zero watermarks) */
const Logout3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[24px] h-[24px] drop-shadow-[0_3px_5px_rgba(225,29,72,0.45)]" aria-hidden="true">
    <defs>
      <radialGradient id="logoutCircle3d" cx="32%" cy="26%" r="74%">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="48%" stopColor="#E11D48" />
        <stop offset="100%" stopColor="#9F1239" />
      </radialGradient>
    </defs>
    {/* Glossy 3D crimson sphere */}
    <circle cx="16" cy="16" r="12.5" fill="url(#logoutCircle3d)" />
    <ellipse cx="12.4" cy="9.2" rx="4.6" ry="2.1" transform="rotate(-22 12.4 9.2)" fill="#FFFFFF" opacity="0.34" />
    {/* Right door frame bracket */}
    <path
      d="M14.2 11.4V9.8C14.2 9.2 14.7 8.8 15.3 8.8H22.2C22.8 8.8 23.2 9.2 23.2 9.8V22.2C23.2 22.8 22.8 23.2 22.2 23.2H15.3C14.7 23.2 14.2 22.8 14.2 22.2V20.6"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Crisp left-pointing exit arrow */}
    <path
      d="M18.2 14.2H13.4V12.1C13.4 11.5 12.7 11.2 12.2 11.6L7.6 15.4C7.2 15.7 7.2 16.3 7.6 16.6L12.2 20.4C12.7 20.8 13.4 20.5 13.4 19.9V17.8H18.2C18.8 17.8 19.2 17.4 19.2 16.8V15.2C19.2 14.6 18.8 14.2 18.2 14.2Z"
      fill="#FFFFFF"
    />
  </svg>
);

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
  const currentLangOption = LANGUAGE_OPTIONS.find((l) => l.code === language);
  const langShortCode =
    language === 'lo'
      ? 'LA'
      : language === 'th'
      ? 'TH'
      : language === 'en'
      ? 'EN'
      : 'ZH';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start bg-[#062244]/55 md:backdrop-blur-sm touch-none"
      role="dialog"
      aria-modal="true"
      aria-label={t.menuDrawerTitle}
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="animate-drawer-slide relative w-[78vw] min-w-[292px] max-w-[368px] h-full rounded-r-[28px] bg-gradient-to-br from-white/97 via-[#EAF5FF]/96 to-[#D4E8FF]/95 md:from-white/95 md:via-[#EAF5FF]/92 md:to-[#D4E8FF]/90 backdrop-blur-md md:backdrop-blur-2xl border-r-[1.5px] border-white/85 shadow-[16px_0_48px_-8px_rgba(4,28,62,0.48),inset_0_1px_1px_rgba(255,255,255,0.95)] flex flex-col justify-between overflow-hidden touch-auto"
      >
        {/* Ambient Glassmorphism Organic Glows & Flowing Curved Lines Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Soft top-right azure glow orb */}
          <div className="hidden sm:block absolute -top-12 -right-12 w-56 h-56 rounded-full bg-gradient-to-br from-[#38BDF8]/35 via-[#3B82F6]/25 to-transparent blur-2xl" />
          {/* Soft mid-left icy glow */}
          <div className="hidden sm:block absolute top-[36%] -left-16 w-48 h-48 rounded-full bg-gradient-to-tr from-[#60A5FA]/20 via-[#BAE6FD]/25 to-transparent blur-2xl" />
          {/* Soft bottom-right deep navy-blue luminous haze */}
          <div className="hidden sm:block absolute -bottom-16 -right-10 w-64 h-64 rounded-full bg-gradient-to-tl from-[#1D4ED8]/24 via-[#0EA5E9]/18 to-transparent blur-3xl" />

          {/* Flowing translucent curved ribbons */}
          <svg
            viewBox="0 0 360 780"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full opacity-75"
          >
            <defs>
              <linearGradient id="glassRibbon1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#7DD3FC" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0.18" />
              </linearGradient>
              <linearGradient id="glassRibbon2" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
                <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.12" />
              </linearGradient>
            </defs>
            <path
              d="M195 -10 C 215 95, 290 140, 370 155"
              fill="none"
              stroke="url(#glassRibbon1)"
              strokeWidth="1.5"
            />
            <path
              d="M225 -10 C 245 85, 305 122, 370 135"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.65"
              strokeWidth="1"
            />
            <path
              d="M-15 168 C 95 198, 225 148, 375 198"
              fill="none"
              stroke="url(#glassRibbon1)"
              strokeWidth="1.4"
            />
            <path
              d="M-15 182 C 110 212, 235 168, 375 212"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.55"
              strokeWidth="1"
            />
            <path
              d="M-20 560 C 85 520, 230 615, 375 555"
              fill="none"
              stroke="url(#glassRibbon2)"
              strokeWidth="1.4"
            />
            <path
              d="M-20 690 C 115 645, 245 730, 375 680"
              fill="none"
              stroke="url(#glassRibbon2)"
              strokeWidth="1.6"
            />
          </svg>

          {/* Subtle inner right light-catching highlight edge */}
          <div className="absolute inset-y-0 right-0 w-[1.5px] bg-gradient-to-b from-white via-sky-200/70 to-white/60" />
        </div>

        {/* Scrollable Glass Content */}
        <div className="relative z-10 flex-1 overflow-y-auto overscroll-contain">
          {/* Top Header Bar */}
          <div className="px-4 pt-4 pb-3.5 bg-gradient-to-r from-white/92 via-[#E9F5FF]/90 to-[#CBE4FF]/88 md:from-white/75 md:via-[#E9F5FF]/70 md:to-[#CBE4FF]/70 backdrop-blur-sm md:backdrop-blur-xl border-b border-white/75 flex items-center justify-between gap-2 sticky top-0 z-20">
            <p className="font-display text-base sm:text-[17px] font-extrabold text-[#0A2540] tracking-tight truncate">
              {t.menuDrawerTitle}
            </p>

            {/* Redesigned Glassy Capsule Return Button */}
            <button
              type="button"
              onClick={onClose}
              className="group inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full bg-gradient-to-b from-white/95 via-[#EAF5FF]/95 to-[#D2E8FF]/95 hover:from-white hover:to-[#C2E1FF] active:scale-[0.97] border border-white ring-1 ring-sky-300/65 shadow-[0_6px_16px_-4px_rgba(14,116,214,0.34),inset_0_1px_1px_rgba(255,255,255,1)] text-[#0B3B68] text-xs font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600 focus-visible:outline-offset-2"
            >
              <CornerUpLeft className="w-3.5 h-3.5 text-[#0284C7] drop-shadow-[0_0_5px_rgba(56,189,248,0.65)] transition-transform duration-200 group-hover:-translate-x-0.5 shrink-0" />
              <span>{t.backBtn}</span>
            </button>
          </div>

          {/* User Profile Glass Header Card */}
          {customerName && (
            <div className="px-4 py-4 border-b border-sky-200/55 bg-white/65 md:bg-white/45 md:backdrop-blur-md flex items-center gap-3.5">
              {/* Animated Luminous Avatar Frame + Glowing Green Status Dot */}
              <div className="relative shrink-0">
                <div className="relative p-[2.5px] rounded-2xl overflow-hidden shadow-[0_8px_20px_-6px_rgba(2,132,199,0.45)]">
                  {/* Animated subtle conic luminous halo */}
                  <span
                    aria-hidden="true"
                    className="animate-avatar-halo pointer-events-none absolute -inset-3 bg-[conic-gradient(from_0deg,#38BDF8,#2563EB,#93C5FD,#10B981,#38BDF8)] opacity-85"
                  />
                  <div
                    style={
                      customerAvatarFrameColor && customerAvatarFrameColor !== 'none'
                        ? { borderColor: customerAvatarFrameColor }
                        : undefined
                    }
                    className={`relative w-12 h-12 aspect-square rounded-[13px] bg-white p-[1.5px] transition-all ${
                      customerAvatarFrameColor && customerAvatarFrameColor !== 'none'
                        ? 'border-[2px]'
                        : 'border border-white'
                    }`}
                  >
                    <div className="w-full h-full rounded-[10px] overflow-hidden bg-gradient-to-br from-sky-50 to-blue-100 flex items-center justify-center text-sky-600">
                      {customerAvatarUrl ? (
                        <img
                          src={customerAvatarUrl}
                          alt={customerName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-5 h-5" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Glowing Green Online / Verification Dot */}
                <span
                  title={isKycVerified ? 'ຢືນຢັນສຳເລັດ' : 'ຍັງບໍ່ຢືນຢັນຕົວຕົນ'}
                  className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-[2.5px] border-white ${
                    isKycVerified
                      ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.9)]'
                      : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.75)]'
                  }`}
                />
              </div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-[14px] sm:text-[15px] font-extrabold text-[#0B2239] truncate leading-tight">
                  {customerName}
                </p>
                {customerPhone && (
                  <p className="text-xs font-mono-tabular font-medium text-slate-600 truncate">
                    {customerPhone}
                  </p>
                )}
                {isKycVerified && (
                  <div className="inline-flex items-center gap-1.5 pt-0.5 text-[11px] font-bold text-emerald-700">
                    <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center shadow-[0_2px_6px_rgba(16,185,129,0.5)] shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3.2]" />
                    </span>
                    <span>ຢືນຢັນສຳເລັດ</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Interactive 3D & Glassmorphism Navigation List */}
          <nav className="px-3 py-3 space-y-1.5" aria-label={t.menuDrawerTitle}>
            {/* 1. Profile (ໂປຣໄຟລ໌) */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('profile');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(14,116,214,0.28)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="blue">
                  <Profile3DIcon />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-[#0369A1] truncate transition-colors">
                  {t.menuProfile}
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>

            {/* 2. Store Credit (ຍອດສະສົມ) */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('credit');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(16,185,129,0.24)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="emerald">
                  <Credit3DIcon />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-emerald-800 truncate transition-colors">
                  ຍອດສະສົມ
                </span>
              </span>
              <span className="flex items-center gap-2 shrink-0">
                {storeCreditBalance > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-gradient-to-b from-white/95 to-emerald-50/90 border border-emerald-200/90 shadow-[0_3px_10px_-3px_rgba(16,185,129,0.3)] text-emerald-700 text-[11px] font-extrabold font-mono-tabular">
                    {formatPrice(storeCreditBalance)}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
              </span>
            </button>

            {/* 3. Discount Vouchers (ບັດສ່ວນຫຼຸດ) */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('vouchers');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(244,63,94,0.24)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="rose">
                  <Voucher3DIcon />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-rose-700 truncate transition-colors">
                  ບັດສ່ວນຫຼຸດ
                </span>
              </span>
              <span className="flex items-center gap-2 shrink-0">
                {savedVoucherCount > 0 && (
                  <span className="min-w-[24px] h-6 px-1.5 rounded-full bg-gradient-to-b from-[#FB7185] via-[#F43F5E] to-[#E11D48] text-white text-[11px] font-extrabold font-mono-tabular flex items-center justify-center border border-white/70 shadow-[0_4px_12px_-1px_rgba(244,63,94,0.65),inset_0_1px_1px_rgba(255,255,255,0.6)]">
                    {savedVoucherCount}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-rose-500 group-hover:translate-x-0.5 transition-all" />
              </span>
            </button>

            {/* 4. Notifications (ການແຈ້ງເຕືອນ) */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('notifications');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(14,116,214,0.28)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="cyan">
                  <Bell3DIcon hasAlert={notificationCount > 0} />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-[#0369A1] truncate transition-colors">
                  {t.menuNotifications}
                </span>
              </span>
              <span className="flex items-center gap-2 shrink-0">
                {notificationCount > 0 && (
                  <span className="min-w-[24px] h-6 px-1.5 rounded-full bg-gradient-to-b from-[#FB7185] via-[#F43F5E] to-[#E11D48] text-white text-[11px] font-extrabold font-mono-tabular flex items-center justify-center border border-white/70 shadow-[0_4px_12px_-1px_rgba(244,63,94,0.65),inset_0_1px_1px_rgba(255,255,255,0.6)]">
                    {notificationCount}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all" />
              </span>
            </button>

            {/* 5. Contact Service (ຕິດຕໍ່ສູນບໍລິການ) */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('support');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(14,116,214,0.28)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="cyan">
                  <Headset3DIcon />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-[#0369A1] truncate transition-colors">
                  {t.menuSupport}
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>

            {/* 6. Language & Currency (ປ່ຽນພາສາ ແລະ ສະກຸນເງິນ) */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('language');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(14,116,214,0.28)] active:scale-[0.985] flex items-center justify-between gap-2 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="blue">
                  <Globe3DIcon />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-[#0369A1] truncate transition-colors">
                  {t.menuChangeLanguage}
                </span>
              </span>
              <span className="flex items-center gap-1.5 shrink-0">
                {/* Glassy Capsule Badges for LA & ₭ LAK */}
                <span className="inline-flex items-center p-0.5 rounded-full bg-white/80 border border-white ring-1 ring-sky-200/75 shadow-[0_4px_12px_-3px_rgba(14,116,214,0.24),inset_0_1px_1px_rgba(255,255,255,0.95)]">
                  <span
                    title={currentLangOption?.nativeLabel}
                    className="px-2 py-0.5 rounded-full bg-gradient-to-b from-[#E0F2FE] to-[#BAE6FD] text-[#0369A1] text-[10px] font-extrabold tracking-wide whitespace-nowrap"
                  >
                    {langShortCode}
                  </span>
                  <span className="px-2 py-0.5 text-[#0F2C4C] font-mono-tabular text-[10px] font-bold whitespace-nowrap">
                    {currencyOption.symbol} {currency}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all shrink-0" />
              </span>
            </button>

            {/* 7. Terms of Service (ເງື່ອນໄຂການໃຫ້ບໍລິການ) */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('terms');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(14,116,214,0.28)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="indigo">
                  <Terms3DIcon />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-[#0369A1] truncate transition-colors">
                  {t.menuTerms}
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>

            {/* 8. Featured Bottom Capsule CTA: Shop Registration (ສະໝັກຮ້ານຄ້າ) */}
            <div className="pt-2 pb-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectSection('shop_registration');
                }}
                className="group relative w-full min-h-[60px] px-3.5 py-2.5 rounded-[22px] bg-gradient-to-r from-[#CBE8FF]/85 via-[#E7F4FF]/92 to-[#C5E3FF]/85 hover:from-[#BFE2FF]/95 hover:via-[#EEF7FF] hover:to-[#B8DDFF]/95 active:scale-[0.985] border-[1.5px] border-[#60A5FA]/80 ring-1 ring-white/90 shadow-[0_12px_26px_-8px_rgba(2,132,199,0.42),inset_0_1.5px_2px_rgba(255,255,255,0.98)] flex items-center justify-between gap-2.5 text-left transition-all duration-200 overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                {/* Top specular glass sheen */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-0.5 h-5 rounded-full bg-gradient-to-b from-white/75 to-transparent"
                />

                <span className="relative z-10 flex items-center gap-3 min-w-0">
                  <IconMedallion tone="shop" shape="circle">
                    <Shop3DIcon />
                  </IconMedallion>
                  <span className="text-[14.5px] sm:text-[15px] font-extrabold bg-gradient-to-r from-[#072B52] via-[#0369A1] to-[#0284C7] bg-clip-text text-transparent truncate">
                    ສະໝັກຮ້ານຄ້າ
                  </span>
                </span>

                <span className="relative z-10 flex items-center gap-1.5 shrink-0">
                  {shopApplicationStatus === 'pending' && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100/95 border border-amber-300 text-amber-900 text-[10px] font-extrabold shadow-2xs whitespace-nowrap">
                      ລໍຖ້າອະນຸມັດ
                    </span>
                  )}
                  {shopApplicationStatus === 'rejected' && (
                    <span className="px-2 py-0.5 rounded-full bg-gradient-to-b from-rose-400 to-rose-600 text-white text-[10px] font-extrabold shadow-[0_3px_10px_rgba(244,63,94,0.5)] whitespace-nowrap">
                      ແກ້ໄຂ
                    </span>
                  )}
                  {shopApplicationStatus === 'approved' && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100/95 border border-emerald-300 text-emerald-800 text-[10px] font-extrabold shadow-2xs whitespace-nowrap">
                      ອະນຸມັດແລ້ວ
                    </span>
                  )}
                  <span className="w-7 h-7 rounded-full bg-white/75 border border-white shadow-[0_3px_10px_-2px_rgba(2,132,199,0.3)] flex items-center justify-center text-[#0284C7] group-hover:translate-x-0.5 transition-transform">
                    <ChevronRight className="w-4 h-4 stroke-[2.75]" />
                  </span>
                </span>
              </button>
            </div>

            {/* Secondary Account Actions */}
            <div className="mt-2 pt-2.5 border-t border-white/80 space-y-2">
              {/* Switch Account (ການສະຫຼັບບັນຊີ) */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSwitchAccount();
                }}
                className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(37,99,235,0.26)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <IconMedallion tone="blue">
                    <Swap3DIcon />
                  </IconMedallion>
                  <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-[#0369A1] truncate transition-colors">
                    {t.menuSwitchAccount}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>

              {/* Logout (ອອກຈາກລະບົບ) — Glossy Red Button */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="group w-full min-h-[54px] px-3 py-2 rounded-2xl bg-gradient-to-r from-[#FFE8EC]/90 via-[#FFF2F4]/92 to-[#FFDCE2]/85 hover:from-[#FFD9E0] hover:to-[#FFCCD6] border border-rose-200/95 ring-1 ring-white/85 shadow-[0_8px_20px_-8px_rgba(225,29,72,0.34),inset_0_1px_1px_rgba(255,255,255,0.95)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-500"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <IconMedallion tone="rose">
                    <Logout3DIcon />
                  </IconMedallion>
                  <span className="text-[13.5px] sm:text-sm font-extrabold text-rose-700 group-hover:text-rose-800 truncate transition-colors">
                    {t.menuLogout}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-rose-400 group-hover:text-rose-600 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            </div>
          </nav>
        </div>
      </aside>
    </div>
  );
};
