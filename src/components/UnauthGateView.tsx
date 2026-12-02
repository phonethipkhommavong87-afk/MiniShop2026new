import React from 'react';
import {
  Lock,
  LogIn,
  UserPlus,
  ShoppingBag,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Store,
} from 'lucide-react';
import { STORE_LOGO_URL } from '../data/products';
import { AmbientGlassBackground } from './AmbientGlassBackground';

interface UnauthGateViewProps {
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onGoogleCustomerSignIn?: () => Promise<void>;
  onCopyContact?: (label: string, value: string) => void;
  supportEmail?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  sharedStoreBannerName?: string | null;
}

export const UnauthGateView: React.FC<UnauthGateViewProps> = ({
  onOpenLogin,
  onOpenRegister,
  onRefresh,
  isRefreshing = false,
  sharedStoreBannerName,
}) => {
  return (
    <div className="w-full min-h-screen flex flex-col bg-transparent text-[#0B2239] relative">
      <AmbientGlassBackground />

      {/* Restricted Glass Top Bar: Customer Brand + Member Auth Actions + Top-Right Refresh */}
      <header className="sticky top-0 z-30 w-full bg-gradient-to-r from-white/82 via-[#EDF6FF]/82 to-[#DCF0FF]/82 backdrop-blur-2xl border-b border-white/90 shadow-[0_8px_28px_-10px_rgba(10,52,99,0.2)]">
        <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="p-[2px] rounded-full bg-gradient-to-br from-[#38BDF8] via-[#2563EB] to-[#BAE6FD] shadow-[0_4px_12px_-2px_rgba(2,132,199,0.45)] shrink-0">
              <img
                src={STORE_LOGO_URL}
                alt="Mini Shop Logo"
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-white shrink-0"
              />
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#0A2540]">
              Mini Shop
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenLogin}
              className="btn-3d-blue inline-flex items-center gap-1.5 min-h-[38px] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>ເຂົ້າສູ່ລະບົບ</span>
            </button>
            <button
              type="button"
              onClick={onOpenRegister}
              className="glass-capsule inline-flex items-center gap-1.5 min-h-[38px] px-3 sm:px-4 py-2 text-xs sm:text-sm font-extrabold text-[#0B3B68] rounded-full transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-[#0284C7] shrink-0" />
              <span className="hidden xs:inline sm:inline">ລົງທະບຽນ</span>
            </button>
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                title="ໂຫຼດຂໍ້ມູນໃໝ່"
                aria-label="ໂຫຼດຂໍ້ມູນໃໝ່"
                className="w-9 h-9 rounded-full bg-gradient-to-br from-white via-[#EEF7FF] to-[#D4EAFF] hover:from-white hover:to-[#C0E2FF] border border-white ring-1 ring-sky-200/80 shadow-[0_6px_16px_-4px_rgba(2,132,199,0.34)] flex items-center justify-center text-[#0369A1] transition-all active:scale-[0.95] disabled:opacity-70 shrink-0 cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 stroke-[2.5] ${isRefreshing ? 'animate-spin' : ''}`}
                />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content: Glassmorphism Member Login/Register Gate + Lao Notice Card */}
      <main className="relative z-10 flex-1 py-8 sm:py-10 lg:py-12 flex items-center glass-surface-scope">
        <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-12">
          {sharedStoreBannerName && (
            <div className="mb-5 p-4 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-lg flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-sky-100">
                  ລິ້ງແຊຣ໌ໂປຣໄຟລ໌ຮ້ານຄ້າ
                </p>
                <p className="text-sm font-extrabold leading-snug">
                  ກະລຸນາເຂົ້າສູ່ລະບົບ ຫຼື ລົງທະບຽນກ່ອນ ເພື່ອເຂົ້າຊົມຮ້ານ &ldquo;{sharedStoreBannerName}&rdquo; ທັນທີ
                </p>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-stretch">
            {/* Left: Member Access Gate */}
            <section className="lg:col-span-5 glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-3.5">
                <div className="p-[2.5px] rounded-full bg-gradient-to-br from-[#38BDF8] via-[#2563EB] to-[#BAE6FD] shadow-[0_8px_20px_-4px_rgba(2,132,199,0.45)] shrink-0">
                  <img
                    src={STORE_LOGO_URL}
                    alt="Mini Shop"
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border-2 border-white shrink-0"
                  />
                </div>
                <div>
                  <h1 className="font-display text-2xl font-extrabold text-[#0A2540] leading-tight">
                    Mini Shop
                  </h1>
                  <p className="text-xs font-semibold text-[#0369A1] mt-0.5">
                    ຮ້ານຄ້າອອນລາຍສຳລັບສະມາຊິກ
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/65 border border-white/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)] space-y-2">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#0A2540]">
                  <Lock className="w-4 h-4 text-[#0284C7] shrink-0" />
                  <span>ກະລຸນາເຂົ້າສູ່ລະບົບກ່ອນໃຊ້ບໍລິການ</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  ເພື່ອຄວາມປອດໄພ ແລະ ການບໍລິການທີ່ຄົບຖ້ວນ ທ່ານຕ້ອງເຂົ້າສູ່ລະບົບ ຫຼື ລົງທະບຽນສະມາຊິກກ່ອນ ຈຶ່ງຈະສາມາດເບິ່ງລາຍການສິນຄ້າ ໂປຣໂມຊັນ ກະຕ່າສິນຄ້າ ແລະ ບໍລິການອື່ນໆຂອງຮ້ານໄດ້
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="btn-3d-blue w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-extrabold rounded-2xl transition-all active:scale-[0.98] cursor-pointer"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>ເຂົ້າສູ່ລະບົບ (ສຳລັບສະມາຊິກ)</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="glass-capsule w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-extrabold text-[#0B3B68] rounded-2xl transition-all active:scale-[0.98] cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-[#0284C7] shrink-0" />
                  <span>ລົງທະບຽນສະມາຊິກໃໝ່</span>
                </button>
              </div>
            </section>

            {/* Right: Lao Member Welcome & Access Notice Panel */}
            <section className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#38BDF8] via-[#0284C7] to-[#1D4ED8] flex items-center justify-center text-white shadow-[0_10px_22px_-6px_rgba(2,132,199,0.55),inset_0_1px_1px_rgba(255,255,255,0.6)] shrink-0">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0A2540] leading-snug">
                      ຍິນດີຕ້ອນຮັບສູ່ Mini Shop
                    </h2>
                    <p className="text-xs sm:text-sm font-semibold text-[#0369A1]">
                      ແຈ້ງການສຳລັບລູກຄ້າ ແລະ ສະມາຊິກ
                    </p>
                  </div>
                </div>

                <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-white/85 via-[#F0F8FF]/80 to-[#E0F2FE]/70 border border-white shadow-[0_10px_28px_-14px_rgba(10,52,99,0.22),inset_0_1px_1px_rgba(255,255,255,0.95)]">
                  <p className="text-base sm:text-lg font-bold text-[#0A2540] leading-relaxed">
                    ກະລຸນາເຂົ້າສູ່ເວັບໄຊເພື່ອເບິ່ງສິນຄ້າ ແລະ ສັ່ງຊື້ສິນຄ້າໄດ້ ຖ້າຫາກວ່າຍັງບໍ່ມີສະມາຊິກ ກະລຸນາລົງທະບຽນສະມາຊິກກ່ອນ ຂໍຂອບໃຈ
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-white/65 border border-white/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0284C7]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>ຂັ້ນຕອນທີ 1</span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[#0A2540]">
                      ລົງທະບຽນສະມາຊິກ
                    </p>
                    <p className="text-xs text-[#3C5675] leading-relaxed">
                      ສ້າງບັນຊີສະມາຊິກໃໝ່ໄດ້ຟຣີ ສະດວກ ແລະ ວ່ອງໄວ
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/65 border border-white/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0284C7]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>ຂັ້ນຕອນທີ 2</span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[#0A2540]">
                      ເຂົ້າສູ່ລະບົບເວັບໄຊ
                    </p>
                    <p className="text-xs text-[#3C5675] leading-relaxed">
                      ເຂົ້າເຖິງສິນຄ້າຫຼາກຫຼາຍໝວດໝູ່ ແລະ ໂປຣໂມຊັນພິເສດ
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/65 border border-white/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0284C7]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>ຂັ້ນຕອນທີ 3</span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[#0A2540]">
                      ເລືອກຊື້ ແລະ ສັ່ງຊື້ສິນຄ້າ
                    </p>
                    <p className="text-xs text-[#3C5675] leading-relaxed">
                      ຕິດຕາມສະຖານະການຈັດສົ່ງໄດ້ຕະຫຼອດ 24 ຊົ່ວໂມງ
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-4 border-t border-white/80 text-xs font-semibold text-[#3B6086]">
                <ShieldCheck className="w-4 h-4 text-[#0284C7] shrink-0" />
                <span>ລະບົບສະມາຊິກ Mini Shop · ປອດໄພ ໝັ້ນໃຈທຸກການສັ່ງຊື້</span>
              </div>
            </section>
          </div>
        </div>
      </main>

      <footer className="relative z-10 w-full bg-white/70 backdrop-blur-xl border-t border-white/85 py-5">
        <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-medium text-[#3B6086]">
          <span>Mini Shop · ກະລຸນາເຂົ້າສູ່ລະບົບເພື່ອເຂົ້າເຖິງບໍລິການທັງໝົດ</span>
          <span>Mini Shop · ຊັອບປິ້ງອອນລາຍສະດວກ ປອດໄພ</span>
        </div>
      </footer>
    </div>
  );
};
