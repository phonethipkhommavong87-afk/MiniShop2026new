import React, { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  ShieldCheck,
  Smartphone,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AdminSessionState,
  loginAdminByPhone,
  registerAdminByPhone,
} from '../services/adminAuthService';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (session: AdminSessionState) => void;
  initialMode?: 'login' | 'register';
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'login',
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const resetMessages = () => {
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    const cleanPhone = phone.trim();
    const cleanPassword = password.trim();

    if (!cleanPhone || !cleanPassword) {
      setErrorMessage('ກະລຸນາປ້ອນເບີໂທລະສັບ ແລະ ລະຫັດຜ່ານໃຫ້ຄົບຖ້ວນ');
      return;
    }

    if (mode === 'register') {
      if (!displayName.trim()) {
        setErrorMessage('ກະລຸນາປ້ອນຊື່ແອັດມິນ (ໃຊ້ສະແດງເມື່ອຕອບແຊັດລູກຄ້າ)');
        return;
      }
      if (cleanPassword.length < 4) {
        setErrorMessage('ກະລຸນາຕັ້ງລະຫັດຜ່ານຢ່າງໜ້ອຍ 4 ຕົວອັກສອນ');
        return;
      }
      if (cleanPassword !== confirmPassword.trim()) {
        setErrorMessage('ຢືນຢັນລະຫັດຜ່ານບໍ່ກົງກັນ ກະລຸນາກວດສອບອີກຄັ້ງ');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const session =
        mode === 'register'
          ? await registerAdminByPhone({
              phone: cleanPhone,
              password: cleanPassword,
              displayName: displayName.trim(),
            })
          : await loginAdminByPhone({
              phone: cleanPhone,
              password: cleanPassword,
            });
      onSuccess(session);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'ບໍ່ສາມາດດຳເນີນການໄດ້ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-sky-200 max-w-md w-full shadow-2xl overflow-hidden">
        {/* Top Blue Gradient Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#2563EB] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center backdrop-blur-xs shrink-0">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight">
                ລະບົບຈັດການຫຼັງບ້ານ (Admin)
              </h2>
              <p className="text-xs text-sky-100">
                ເຂົ້າສູ່ລະບົບ ຫຼື ສະໝັກບັນຊີແອັດມິນດ້ວຍເບີໂທລະສັບ ແລະ ລະຫັດຜ່ານ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ປິດໜ້າຕ່າງ"
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* 2-Tab Switcher: Login / Register */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-sky-50 border border-sky-100">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                resetMessages();
              }}
              className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-sky-900 shadow-sm border border-sky-200/80'
                  : 'text-slate-600 hover:text-sky-800'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>ເຂົ້າສູ່ລະບົບແອັດມິນ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                resetMessages();
              }}
              className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-sky-900 shadow-sm border border-sky-200/80'
                  : 'text-slate-600 hover:text-sky-800'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>ສະໝັກບັນຊີແອັດມິນ</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  ຊື່ໂປຣໄຟລ໌ແອັດມິນ (ສະແດງໃຫ້ລູກຄ້າເຫັນເມື່ອຮັບແຊັດ) *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="ເຊັ່ນ ແອັດມິນພອນທິບ / ຝ່າຍບໍລິການລູກຄ້າ"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F8FCFF] border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                ເບີໂທລະສັບແອັດມິນ *
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  inputMode="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="ເຊັ່ນ 02097315462"
                  className="w-full pl-10 pr-4 py-2.5 text-sm font-mono-tabular bg-[#F8FCFF] border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                ລະຫັດຜ່ານ *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="ປ້ອນລະຫັດຜ່ານແອັດມິນ"
                  className="w-full pl-10 pr-11 py-2.5 text-sm bg-[#F8FCFF] border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-sky-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  ຢືນຢັນລະຫັດຜ່ານ *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="ປ້ອນລະຫັດຜ່ານອີກຄັ້ງ"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F8FCFF] border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
                  />
                </div>
              </div>
            )}

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#0284C7] to-[#2563EB] hover:from-[#0369A1] hover:to-[#1D4ED8] disabled:opacity-60 text-white font-bold text-sm shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === 'register' ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              <span>
                {mode === 'register'
                  ? 'ສະໝັກ ແລະ ເຂົ້າສູ່ລະບົບຫຼັງບ້ານທັນທີ'
                  : 'ເຂົ້າສູ່ລະບົບຫຼັງບ້ານ'}
              </span>
            </button>
          </form>

          <p className="text-[11px] text-center text-slate-500 leading-relaxed">
            ລະບົບເຂົ້າສູ່ລະບົບແອັດມິນແບບໃໝ່ ສະດວກວ່ອງໄວດ້ວຍເບີໂທລະສັບ ແລະ ລະຫັດຜ່ານ (ຄົງສະຖານະແອັດມິນນານ 7 ວັນ)
          </p>
        </div>
      </div>
    </div>
  );
};
