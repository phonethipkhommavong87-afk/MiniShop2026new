import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Smartphone,
  BadgeCheck,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  X,
  Clock,
  AlertCircle,
} from 'lucide-react';
import {
  AdminSessionState,
  loginAdminWithCredentials,
} from '../services/adminAuthService';
import { STORE_LOGO_URL } from '../data/products';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (session: AdminSessionState) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [phone, setPhone] = useState('');
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setPhone('');
      setAdminId('');
      setPassword('');
      setShowPassword(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!phone.trim() || !adminId.trim() || !password.trim()) {
      setError(
        'ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບທັງ 3 ຊ່ອງ: ເບີໂທລະສັບ, Admin ID ແລະ ລະຫັດຜ່ານ'
      );
      return;
    }

    setSubmitting(true);
    try {
      const session = await loginAdminWithCredentials({
        phone: phone.trim(),
        adminId: adminId.trim(),
        password: password.trim(),
      });
      onSuccess(session);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'ຂໍ້ມູນແອັດມິນບໍ່ຖືກຕ້ອງ ກະລຸນາກວດສອບທັງ 3 ຊ່ອງອີກຄັ້ງ'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="ເຂົ້າສູ່ລະບົບແອັດມິນ"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl border border-sky-200 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0C4A6E] via-[#0369A1] to-[#0284C7] px-6 py-5 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white p-1 border border-sky-200 flex items-center justify-center shrink-0">
              <img
                src={STORE_LOGO_URL}
                alt="Mini Shop"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold leading-tight flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-sky-200 shrink-0" />
                <span>ເຂົ້າສູ່ລະບົບແອັດມິນ (Admin)</span>
              </h2>
              <p className="text-[11px] text-sky-100 mt-0.5">
                ຢືນຢັນຕົວຕົນແອັດມິນຫຼັກໃຫ້ຄົບທັງ 3 ຊ່ອງ
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="ປິດ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 flex items-start gap-2.5 text-[11px] text-sky-900 leading-relaxed">
            <Clock className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <span>
              ຈຳກັດສິດສະເພາະບັນຊີແອັດມິນຫຼັກ 1 ບັນຊີເທົ່ານັ້ນ (ປິດການສະໝັກແອັດມິນໃໝ່) · ເມື່ອເຂົ້າສູ່ລະບົບແລ້ວຈະຈື່ສະຖານະໄວ້{' '}
              <strong>7 ວັນ</strong> ແລ້ວອອກຈາກລະບົບອັດຕະໂນມັດ
            </span>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Field 1: Phone Number */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              1. ເບີໂທລະສັບແອັດມິນ (Phone Number) *
            </label>
            <div className="relative">
              <Smartphone className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                inputMode="tel"
                autoComplete="off"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="ປ້ອນເບີໂທລະສັບແອັດມິນ"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* Field 2: Admin ID */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              2. ໄອດີແອັດມິນ (Admin ID) *
            </label>
            <div className="relative">
              <BadgeCheck className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                required
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                placeholder="ປ້ອນ Admin ID"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* Field 3: Password */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              3. ລະຫັດຜ່ານແອັດມິນ (Password) *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="ປ້ອນລະຫັດຜ່ານແອັດມິນ"
                className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-700"
                aria-label="Toggle password"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-gradient-to-r from-[#0284C7] to-[#0369A1] hover:from-[#0369A1] hover:to-[#075985] rounded-xl transition-all shadow-sm disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>ກຳລັງກວດສອບສິດແອັດມິນ...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>ຢືນຢັນເຂົ້າສູ່ໂໝດແອັດມິນ</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
