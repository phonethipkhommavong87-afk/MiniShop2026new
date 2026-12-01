import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Gamepad2,
  ImagePlus,
  Package,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppLanguage } from '../../types/shop';
import { GameTopUpItem } from '../GameTopUpBanner';
import { LOGO_GAMING_CATEGORY_URL } from '../../data/brandLogos';
import { useCurrency } from '../../context/CurrencyContext';

interface AdminGameTopUpTabProps {
  language: AppLanguage;
  gameTopUps: GameTopUpItem[];
  onSaveGameTopUp: (game: GameTopUpItem) => void;
  onDeleteGameTopUp: (gameId: string) => void;
}

const GRADIENT_PRESETS = [
  {
    label: 'ຟ້ານ້ຳເງິນ',
    value: 'from-[#0F172A] via-[#1E3A8A] to-[#0284C7]',
    accent: 'text-cyan-200',
  },
  {
    label: 'ຟ້າຂຽວ',
    value: 'from-[#1E293B] via-[#0F766E] to-[#0284C7]',
    accent: 'text-emerald-200',
  },
  {
    label: 'ມ່ວງນ້ຳເງິນ',
    value: 'from-[#0C4A6E] via-[#1D4ED8] to-[#4F46E5]',
    accent: 'text-sky-200',
  },
  {
    label: 'ສົ້ມໄຟ',
    value: 'from-[#311042] via-[#7C2D12] to-[#EA580C]',
    accent: 'text-amber-200',
  },
];

function compressImageFile(
  file: File,
  maxWidth: number,
  maxHeight: number,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ບໍ່ສາມາດອ່ານໄຟລ໌ຮູບພາບໄດ້'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('ຮູບພາບບໍ່ຖືກຕ້ອງ'));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const compressed = canvas.toDataURL(outputType, quality);
        resolve(compressed);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const AdminGameTopUpTab: React.FC<AdminGameTopUpTabProps> = ({
  gameTopUps,
  onSaveGameTopUp,
  onDeleteGameTopUp,
}) => {
  const { formatPrice } = useCurrency();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [currencyName, setCurrencyName] = useState('ເພັດ (Diamonds)');
  const [logoUrl, setLogoUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [description, setDescription] = useState('');
  const [regularPrice, setRegularPrice] = useState('');
  const [promoPrice, setPromoPrice] = useState('');
  const [stock, setStock] = useState('100');
  const [gradientIndex, setGradientIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isProcessingImg, setIsProcessingImg] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCurrencyName('ເພັດ (Diamonds)');
    setLogoUrl('');
    setBannerUrl('');
    setDescription('');
    setRegularPrice('');
    setPromoPrice('');
    setStock('100');
    setGradientIndex(0);
    setErrorMsg(null);
  };

  const handleLoadForEdit = (game: GameTopUpItem) => {
    setEditingId(game.id);
    setName(game.name);
    setCurrencyName(game.currencyName || 'ເພັດ / ຄູປອງ');
    setLogoUrl(game.logoUrl || '');
    setBannerUrl(game.image || '');
    setDescription(game.description || game.subtitle || '');
    setRegularPrice(
      typeof game.regularPrice === 'number' && game.regularPrice > 0
        ? String(game.regularPrice)
        : ''
    );
    setPromoPrice(
      typeof game.promoPrice === 'number' && game.promoPrice > 0
        ? String(game.promoPrice)
        : ''
    );
    setStock(
      typeof game.stock === 'number' ? String(game.stock) : '100'
    );
    const matchedIdx = GRADIENT_PRESETS.findIndex((p) => p.value === game.gradient);
    setGradientIndex(matchedIdx >= 0 ? matchedIdx : 0);
    setErrorMsg(null);
    setSuccessMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('ກະລຸນາເລືອກໄຟລ໌ຮູບພາບສຳລັບໂລໂກ້ເກມ');
      return;
    }
    setIsProcessingImg(true);
    setErrorMsg(null);
    try {
      const compressed = await compressImageFile(file, 360, 360, 0.85);
      setLogoUrl(compressed);
    } catch {
      setErrorMsg('ອັບໂຫຼດໂລໂກ້ບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່');
    } finally {
      setIsProcessingImg(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('ກະລຸນາເລືອກໄຟລ໌ຮູບພາບສຳລັບພາບພື້ນຫຼັງແບນເນີ');
      return;
    }
    setIsProcessingImg(true);
    setErrorMsg(null);
    try {
      const compressed = await compressImageFile(file, 1280, 720, 0.82);
      setBannerUrl(compressed);
    } catch {
      setErrorMsg('ອັບໂຫຼດພາບພື້ນຫຼັງແບນເນີບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່');
    } finally {
      setIsProcessingImg(false);
      if (bannerInputRef.current) bannerInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    const regPriceNum = Math.max(0, Math.round(Number(regularPrice) || 0));
    const promoPriceNum = Math.max(0, Math.round(Number(promoPrice) || 0));
    const stockNum = Math.max(0, Math.round(Number(stock) || 0));

    if (!trimmedName) {
      setErrorMsg('ກະລຸນາປ້ອນຊື່ເກມ');
      return;
    }
    if (!bannerUrl.trim()) {
      setErrorMsg('ກະລຸນາອັບໂຫຼດ ຫຼື ໃສ່ລິ້ງພາບພື້ນຫຼັງແບນເນີ');
      return;
    }
    if (regPriceNum <= 0 && promoPriceNum <= 0) {
      setErrorMsg('ກະລຸນາປ້ອນລາຄາປົກກະຕິ ຫຼື ລາຄາໂປຣໂມຊັນ');
      return;
    }

    const effectiveReg = regPriceNum > 0 ? regPriceNum : promoPriceNum;
    const effectivePromo =
      promoPriceNum > 0 && promoPriceNum <= effectiveReg
        ? promoPriceNum
        : effectiveReg;

    const discountPct =
      effectiveReg > effectivePromo
        ? Math.max(
            1,
            Math.round(((effectiveReg - effectivePromo) / effectiveReg) * 100)
          )
        : 0;

    const preset = GRADIENT_PRESETS[gradientIndex] || GRADIENT_PRESETS[0];
    const existing = editingId
      ? gameTopUps.find((g) => g.id === editingId)
      : undefined;

    const gameRecord: GameTopUpItem = {
      id:
        editingId ||
        `game_${trimmedName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'custom'}_${Date.now().toString(36)}`,
      name: trimmedName,
      currencyName: currencyName.trim() || 'ເພັດ / ຄູປອງ',
      discountBadge:
        discountPct > 0
          ? `ຫຼຸດ ${discountPct}%`
          : existing?.discountBadge || 'ລາຄາພິເສດ',
      headline: `ເຕີມເກມ ${trimmedName} ລາຄາພິເສດ`,
      subtitle:
        trimmedDesc ||
        `ເຕີມ ${currencyName.trim() || 'ເກມ'} ໄວທັນໃຈ ປອດໄພ 100%`,
      description:
        trimmedDesc ||
        `ແພັກເກັດເຕີມເກມ ${trimmedName} ເຂົ້າໄວທັນທີ ປອດໄພ 100%`,
      regularPrice: effectiveReg,
      promoPrice: effectivePromo,
      stock: stockNum,
      image: bannerUrl.trim(),
      logoUrl: logoUrl.trim() || bannerUrl.trim(),
      logoBgClass: existing?.logoBgClass || 'bg-slate-900',
      logoImgClass: existing?.logoImgClass || 'object-cover',
      gradient: preset.value,
      accentColor: preset.accent,
      isCustom: existing ? existing.isCustom : true,
    };

    onSaveGameTopUp(gameRecord);
    setSuccessMsg(
      editingId
        ? `ອັບເດດລາຍການເຕີມເກມ "${trimmedName}" ຮຽບຮ້ອຍແລ້ວ`
        : `ເພີ່ມເກມ "${trimmedName}" ເຂົ້າລະບົບຮຽບຮ້ອຍແລ້ວ`
    );
    resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-white border border-sky-200 p-1 flex items-center justify-center shadow-sm shrink-0">
            <img
              src={LOGO_GAMING_CATEGORY_URL}
              alt="ຈັດການເຕີມເກມ"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0A2540]">
              ຈັດການ & ເພີ່ມລາຍການເຕີມເກມ
            </h3>
            <p className="text-xs text-[#3C5675]">
              ເພີ່ມເກມໃໝ່, ອັບໂຫຼດໂລໂກ້ ແລະ ພາບພື້ນຫຼັງແບນເນີ, ກຳນົດລາຄາ ແລະ ສະຕັອກ ສະແດງຜົນໜ້າເວັບທັນທີ
            </p>
          </div>
        </div>
        <span className="glass-capsule px-3.5 py-1.5 rounded-full text-xs font-extrabold text-[#0369A1] font-mono-tabular">
          ທັງໝົດ {gameTopUps.length} ເກມ
        </span>
      </div>

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-sky-100">
          <h4 className="font-display text-base font-extrabold text-[#0A2540] flex items-center gap-2">
            {editingId ? (
              <>
                <Edit3 className="w-4 h-4 text-sky-600" />
                <span>ແກ້ໄຂຂໍ້ມູນເກມເຕີມເງິນ</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 text-sky-600" />
                <span>ເພີ່ມເກມເຕີມເງິນໃໝ່</span>
              </>
            )}
          </h4>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>ຍົກເລີກການແກ້ໄຂ</span>
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Game Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0A2540] block">
              ຊື່ເກມ (Game Name) *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ເຊັ່ນ: PUBG Mobile, RoV, Genshin Impact..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
              required
            />
          </div>

          {/* Currency Unit */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0A2540] block">
              ຊື່ໜ່ວຍເຕີມເກມ (ເຊັ່ນ UC, ເພັດ, ຄູປອງ)
            </label>
            <input
              type="text"
              value={currencyName}
              onChange={(e) => setCurrencyName(e.target.value)}
              placeholder="ເຊັ່ນ: UC (Unknown Cash) ຫຼື ເພັດ (Diamonds)"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
            />
          </div>

          {/* Upload Logo */}
          <div className="space-y-2 p-3.5 rounded-2xl bg-sky-50/70 border border-sky-100">
            <label className="text-xs font-bold text-[#0A2540] flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 text-sky-600" />
              <span>ອັບໂຫຼດຮູບໂລໂກ້ເກມ (Game Logo)</span>
            </label>
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-slate-900 border-2 border-white shadow-sm overflow-hidden flex items-center justify-center shrink-0">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="ຕົວຢ່າງໂລໂກ້"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Gamepad2 className="w-6 h-6 text-sky-300" />
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadLogo}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isProcessingImg}
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-sky-100 border border-sky-200 text-xs font-bold text-[#0B3B68] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-sky-600" />
                  <span>ເລືອກໄຟລ໌ໂລໂກ້</span>
                </button>
                <input
                  type="text"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="ຫຼື ວາງລິ້ງຮູບໂລໂກ້ URL..."
                  className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Upload Banner Background */}
          <div className="space-y-2 p-3.5 rounded-2xl bg-sky-50/70 border border-sky-100">
            <label className="text-xs font-bold text-[#0A2540] flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 text-sky-600" />
              <span>ອັບໂຫຼດພາບພື້ນຫຼັງແບນເນີ (Banner Background) *</span>
            </label>
            <div className="flex items-center gap-3">
              <div className="w-28 h-16 rounded-2xl bg-slate-900 border-2 border-white shadow-sm overflow-hidden flex items-center justify-center shrink-0">
                {bannerUrl ? (
                  <img
                    src={bannerUrl}
                    alt="ຕົວຢ່າງແບນເນີ"
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <span className="text-[10px] text-sky-200 font-semibold">
                    16:9 Cover
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-2">
                <input
                  ref={bannerInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadBanner}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isProcessingImg}
                  onClick={() => bannerInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-sky-100 border border-sky-200 text-xs font-bold text-[#0B3B68] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-sky-600" />
                  <span>ເລືອກໄຟລ໌ພາບພື້ນຫຼັງ</span>
                </button>
                <input
                  type="text"
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="ຫຼື ວາງລິ້ງພາບພື້ນຫຼັງ URL..."
                  className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#0A2540] block">
            ລາຍລະອຽດແພັກເກັດ / ຄຳອະທິບາຍ (Description)
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="ເຊັ່ນ: ແພັກເກັດເຕີມ 660 UC + ໂບນັດພິເສດ ໃຊ້ແຄ່ Player ID ເຂົ້າທັນທີພາຍໃນ 5 ວິນາທີ..."
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
          />
        </div>

        {/* Prices & Stock */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0A2540] block">
              ລາຄາປົກກະຕິ (ກີບ LAK) *
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={regularPrice}
              onChange={(e) => setRegularPrice(e.target.value)}
              placeholder="ເຊັ່ນ: 220000"
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0A2540] block">
              ລາຄາໂປຣໂມຊັນ (ກີບ LAK) *
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={promoPrice}
              onChange={(e) => setPromoPrice(e.target.value)}
              placeholder="ເຊັ່ນ: 180000"
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0A2540] block">
              ຈຳນວນສະຕັອກ (Stock) *
            </label>
            <input
              type="number"
              min={0}
              step={1}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="ເຊັ່ນ: 100"
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {/* Theme Tone Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-sky-100">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-[#3C5675]">ໂທນສີແບນເນີ:</span>
            {GRADIENT_PRESETS.map((preset, idx) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setGradientIndex(idx)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                  gradientIndex === idx
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-sky-200 hover:border-sky-400'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={isProcessingImg}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full btn-3d-blue text-white text-xs sm:text-sm font-extrabold disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{editingId ? 'ບັນທຶກການແກ້ໄຂ' : 'ເພີ່ມລາຍການເຕີມເກມ'}</span>
          </button>
        </div>
      </form>

      {/* Existing Game Top-Up Items List */}
      <div className="space-y-3">
        <h4 className="font-display text-base font-extrabold text-[#0A2540]">
          ລາຍການເກມເຕີມເງິນທັງໝົດໃນລະບົບ ({gameTopUps.length})
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {gameTopUps.map((game) => {
            const hasPromo =
              typeof game.promoPrice === 'number' &&
              game.promoPrice > 0 &&
              typeof game.regularPrice === 'number' &&
              game.regularPrice > game.promoPrice;
            const displayPrice =
              typeof game.promoPrice === 'number' && game.promoPrice > 0
                ? game.promoPrice
                : game.regularPrice || 0;

            return (
              <div
                key={game.id}
                className="glass-card rounded-3xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className={`relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-r ${game.gradient}`}>
                    <img
                      src={game.image}
                      alt={game.name}
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                    {game.discountBadge && (
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-950 px-2.5 py-0.5 text-[10px] font-extrabold">
                        <Sparkles className="w-3 h-3" />
                        <span>{game.discountBadge}</span>
                      </span>
                    )}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center gap-2.5">
                      <div
                        className={`w-11 h-11 rounded-xl overflow-hidden border-2 border-white/80 shrink-0 ${
                          game.logoBgClass || 'bg-slate-900'
                        }`}
                      >
                        {game.logoUrl ? (
                          <img
                            src={game.logoUrl}
                            alt={game.name}
                            className={`w-full h-full ${game.logoImgClass || 'object-cover'}`}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-cyan-300">
                            <Gamepad2 className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 text-white">
                        <p className="text-sm font-extrabold truncate drop-shadow">
                          {game.name}
                        </p>
                        <p className="text-[11px] text-cyan-200 font-semibold truncate">
                          {game.currencyName}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <p className="text-xs text-[#3C5675] line-clamp-2 min-h-[32px]">
                      {game.description || game.subtitle}
                    </p>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        {displayPrice > 0 && (
                          <span className="font-mono-tabular font-extrabold text-sm text-[#0369A1]">
                            {formatPrice(displayPrice)}
                          </span>
                        )}
                        {hasPromo && game.regularPrice && (
                          <span className="font-mono-tabular text-[11px] text-slate-400 line-through">
                            {formatPrice(game.regularPrice)}
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-[11px] font-bold font-mono-tabular">
                        <Package className="w-3 h-3" />
                        <span>ສະຕັອກ {game.stock ?? 0}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-sky-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleLoadForEdit(game)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-xs font-bold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>ແກ້ໄຂ</span>
                  </button>

                  {pendingDeleteId === game.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteGameTopUp(game.id);
                          if (editingId === game.id) resetForm();
                          setPendingDeleteId(null);
                        }}
                        className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                      >
                        ຢືນຢັນລຶບ
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(null)}
                        className="px-2.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        ຍົກເລີກ
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(game.id)}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ລຶບ</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
