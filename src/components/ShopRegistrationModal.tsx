import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  FileCheck2,
  ImagePlus,
  Landmark,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Store,
  User,
  X,
  XCircle,
} from 'lucide-react';
import {
  CustomerBankId,
  CustomerProfile,
  KycDocumentType,
  ShopApplicationRecord,
} from '../types/shop';
import { LAO_PROVINCE_DISTRICTS } from '../data/laoShipping';
import { BankLogo, CUSTOMER_BANK_OPTIONS } from './BankLogos';
import { LiveCameraCaptureModal } from './LiveCameraCaptureModal';
import { compressImageFileToDataUrl } from '../utils/safeImage';
import { SubmitShopApplicationPayload } from '../services/accountSyncService';

const DOC_TYPE_OPTIONS: Array<{ id: KycDocumentType; label: string }> = [
  { id: 'id_card', label: 'ບັດປະຈຳຕົວ' },
  { id: 'passport', label: 'ໜັງສືຜ່ານແດນ (Passport)' },
  { id: 'family_book', label: 'ສຳມະໂນຄົວ' },
  { id: 'driver_license', label: 'ໃບຂັບຂີ່' },
];

const PROFANITY_LIST = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'ควย',
  'เหี้ย',
  'สัส',
  'เย็ด',
  'ມຶງ',
  'ກູ',
  'ສັດ',
  'ຫີ',
  'ຄວຍ',
  'ສີ້',
];

const BLOCKED_EMAIL_DOMAINS = new Set([
  'example.com',
  'example.org',
  'test.com',
  'test.local',
  'localhost',
  'invalid.com',
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'fake.com',
  'asdf.com',
]);

export function validateShopEmail(rawEmail: string): {
  status: 'empty' | 'valid' | 'invalid';
  message?: string;
} {
  const email = rawEmail.trim().toLowerCase();
  if (!email) return { status: 'empty' };
  const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,12}$/i;
  if (!emailRegex.test(email)) {
    return {
      status: 'invalid',
      message: 'ອີເມວນີ້ບໍ່ສາມາດໃຊ້ງານໄດ້ ກະລຸນາກວດສອບຮູບແບບອີເມວໃຫ້ຖືກຕ້ອງ',
    };
  }
  const [localPart, domainPart] = email.split('@');
  if (
    !localPart ||
    localPart.length < 2 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    !domainPart ||
    domainPart.startsWith('-') ||
    domainPart.endsWith('-') ||
    domainPart.includes('..') ||
    BLOCKED_EMAIL_DOMAINS.has(domainPart)
  ) {
    return {
      status: 'invalid',
      message: 'ອີເມວນີ້ບໍ່ສາມາດໃຊ້ງານໄດ້ ກະລຸນາໃຊ້ອີເມວຈິງທີ່ສາມາດຕິດຕໍ່ໄດ້ (ເຊັ່ນ @gmail.com)',
    };
  }
  const domainLabels = domainPart.split('.');
  const tld = domainLabels[domainLabels.length - 1];
  if (!tld || tld.length < 2 || domainLabels.some((lbl) => !lbl.length)) {
    return {
      status: 'invalid',
      message: 'ໂດເມນອີເມວບໍ່ຖືກຕ້ອງ ບໍ່ສາມາດໃຊ້ງານໄດ້',
    };
  }
  return { status: 'valid' };
}

function containsProfanity(text: string): boolean {
  const lower = text.toLowerCase();
  return PROFANITY_LIST.some((bad) => lower.includes(bad));
}

type CameraCaptureStep =
  | null
  | 'doc_front'
  | 'doc_back'
  | 'doc_selfie'
  | 'owner_face';

interface ShopRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCustomer: CustomerProfile | null;
  existingApplication?: ShopApplicationRecord | null;
  onRequireLogin: () => void;
  onSubmitApplication: (
    payload: SubmitShopApplicationPayload
  ) => Promise<ShopApplicationRecord>;
}

export const ShopRegistrationModal: React.FC<ShopRegistrationModalProps> = ({
  isOpen,
  onClose,
  currentCustomer,
  existingApplication,
  onRequireLogin,
  onSubmitApplication,
}) => {
  const logoFileInputRef = useRef<HTMLInputElement | null>(null);

  const [storeName, setStoreName] = useState('');
  const [ownerFullName, setOwnerFullName] = useState('');
  const [productCategoryText, setProductCategoryText] = useState('');
  const [phone, setPhone] = useState('');
  const [logoUrl, setLogoUrl] = useState('');

  // Cascading Location: Province -> District -> Village + Confirm Button
  const [province, setProvince] = useState('');
  const [district, setDistrict] = useState('');
  const [village, setVillage] = useState('');
  const [locationConfirmed, setLocationConfirmed] = useState(false);

  // Documents (Live camera ONLY — no file upload)
  const [docType, setDocType] = useState<KycDocumentType>('id_card');
  const [docNumber, setDocNumber] = useState('');
  const [docFrontImageUrl, setDocFrontImageUrl] = useState('');
  const [docBackImageUrl, setDocBackImageUrl] = useState('');
  const [docSelfieImageUrl, setDocSelfieImageUrl] = useState('');
  const [ownerFaceImageUrl, setOwnerFaceImageUrl] = useState('');

  // Bank Account
  const [bankId, setBankId] = useState<CustomerBankId>('bcel_one');
  const [bankAccountName, setBankAccountName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');

  // Email
  const [email, setEmail] = useState('');

  // Camera & Multi-step modals
  const [cameraStep, setCameraStep] = useState<CameraCaptureStep>(null);
  const [modalStep, setModalStep] = useState<'form' | 'summary' | 'agreement' | 'done'>(
    'form'
  );
  const [agreementKeyword, setAgreementKeyword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Hydrate existing application or customer defaults when opening
  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    setModalStep('form');
    setAgreementKeyword('');

    if (existingApplication) {
      setStoreName(existingApplication.storeName || '');
      setOwnerFullName(existingApplication.ownerFullName || '');
      setProductCategoryText(existingApplication.productCategoryText || '');
      setPhone(existingApplication.phone || '');
      setLogoUrl(existingApplication.logoUrl || '');
      setProvince(existingApplication.province || '');
      setDistrict(existingApplication.district || '');
      setVillage(existingApplication.village || '');
      setLocationConfirmed(
        Boolean(
          existingApplication.province &&
            existingApplication.district &&
            existingApplication.village
        )
      );
      setDocType(existingApplication.docType || 'id_card');
      setDocNumber(existingApplication.docNumber || '');
      setDocFrontImageUrl(existingApplication.docFrontImageUrl || '');
      setDocBackImageUrl(existingApplication.docBackImageUrl || '');
      setDocSelfieImageUrl(existingApplication.docSelfieImageUrl || '');
      setOwnerFaceImageUrl(existingApplication.ownerFaceImageUrl || '');
      setBankId(existingApplication.bankId || 'bcel_one');
      setBankAccountName(existingApplication.bankAccountName || '');
      setBankAccountNumber(existingApplication.bankAccountNumber || '');
      setEmail(existingApplication.email || '');
    } else if (currentCustomer) {
      setOwnerFullName(currentCustomer.fullName || '');
      setPhone(currentCustomer.phone || '');
      setBankAccountName(currentCustomer.fullName || '');
    }
  }, [isOpen, existingApplication, currentCustomer]);

  const districtsForProvince = useMemo(() => {
    const entry = LAO_PROVINCE_DISTRICTS.find((p) => p.province === province);
    return entry ? entry.districts : [];
  }, [province]);

  const emailCheck = useMemo(() => validateShopEmail(email), [email]);

  const rejectedMap = useMemo(() => {
    const map = new Map<string, string>();
    if (existingApplication?.status === 'rejected' && existingApplication.rejectedFields) {
      for (const item of existingApplication.rejectedFields) {
        map.set(item.fieldKey, item.reason);
      }
    }
    return map;
  }, [existingApplication]);

  if (!isOpen) return null;

  const selectedBank =
    CUSTOMER_BANK_OPTIONS.find((b) => b.id === bankId) || CUSTOMER_BANK_OPTIONS[0];

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 480, 0.85);
      setLogoUrl(compressed);
    } catch {
      setFormError('ບໍ່ສາມາດອັບໂຫຼດໂລໂກ້ຮ້ານໄດ້ ກະລຸນາເລືອກໄຟລ໌ຮູບພາບອື່ນ');
    }
  };

  const handleCameraCaptured = (dataUrl: string) => {
    if (cameraStep === 'doc_front') {
      setDocFrontImageUrl(dataUrl);
      if (docType === 'id_card') {
        // Immediately open rear-side camera for ID card
        setCameraStep('doc_back');
        return;
      }
      setCameraStep(null);
      return;
    }
    if (cameraStep === 'doc_back') {
      setDocBackImageUrl(dataUrl);
      setCameraStep(null);
      return;
    }
    if (cameraStep === 'doc_selfie') {
      setDocSelfieImageUrl(dataUrl);
      setCameraStep(null);
      return;
    }
    if (cameraStep === 'owner_face') {
      setOwnerFaceImageUrl(dataUrl);
      setCameraStep(null);
    }
  };

  const validateBeforeSummary = (): string | null => {
    if (!storeName.trim()) return 'ກະລຸນາປ້ອນຊື່ຮ້ານຄ້າ';
    if (containsProfanity(storeName)) {
      return 'ຊື່ຮ້ານມີຄຳຫຍາບຄາຍ ກະລຸນາປ່ຽນຊື່ຮ້ານໃໝ່ (ຫ້າມໃຊ້ຄຳຫຍາບ)';
    }
    if (!ownerFullName.trim()) return 'ກະລຸນາປ້ອນຊື່ ແລະ ນາມສະກຸນເຈົ້າຂອງຮ້ານ';
    if (!productCategoryText.trim()) return 'ກະລຸນາລະບຸປະເພດສິນຄ້າທີ່ຈະຂາຍ';
    if (phone.replace(/\D/g, '').length < 8) {
      return 'ກະລຸນາປ້ອນເບີໂທລະສັບໃຫ້ຖືກຕ້ອງ (ຢ່າງໜ້ອຍ 8 ຕົວເລກ)';
    }
    if (!province || !district || !village.trim() || !locationConfirmed) {
      return 'ກະລຸນາເລືອກແຂວງ, ເມືອງ, ປ້ອນຊື່ບ້ານ ແລະ ກົດ "ບັນທຶກທີ່ຕັ້ງ" ໃຫ້ຄົບຖ້ວນ';
    }
    if (!docNumber.trim()) return 'ກະລຸນາປ້ອນເລກທີ່ເອກະສານປະຈຳຕົວ';
    if (!docFrontImageUrl) return 'ກະລຸນາຖ່າຍຮູບດ້ານໜ້າເອກະສານປະຈຳຕົວດ້ວຍກ້ອງສົດ';
    if (docType === 'id_card' && !docBackImageUrl) {
      return 'ກະລຸນາຖ່າຍຮູບດ້ານຫຼັງບັດປະຈຳຕົວດ້ວຍກ້ອງສົດໃຫ້ຄົບທັງ 2 ດ້ານ';
    }
    if (!docSelfieImageUrl) return 'ກະລຸນາຖ່າຍຮູບຄູ່ກັບເອກະສານປະຈຳຕົວດ້ວຍກ້ອງໜ້າ';
    if (!bankAccountName.trim() || bankAccountNumber.replace(/\D/g, '').length < 6) {
      return 'ກະລຸນາປ້ອນຊື່ບັນຊີ ແລະ ເລກບັນຊີທະນາຄານໃຫ້ຄົບຖ້ວນ';
    }
    if (emailCheck.status !== 'valid') {
      return (
        emailCheck.message ||
        'ກະລຸນາປ້ອນອີເມວຮ້ານຄ້າທີ່ຖືກຕ້ອງ ແລະ ສາມາດໃຊ້ງານໄດ້ຈິງ'
      );
    }
    if (!ownerFaceImageUrl) return 'ກະລຸນາຖ່າຍຮູບໃບໜ້າເຈົ້າຂອງຮ້ານດ້ວຍກ້ອງໜ້າ';
    return null;
  };

  const handleProceedToSummary = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateBeforeSummary();
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setModalStep('summary');
  };

  const handleFinalSubmit = async () => {
    if (agreementKeyword.trim() !== 'ຍອມຮັບ') return;
    setIsSubmitting(true);
    setFormError(null);
    try {
      await onSubmitApplication({
        applicationId:
          existingApplication && existingApplication.status !== 'approved'
            ? existingApplication.id
            : undefined,
        storeName: storeName.trim(),
        ownerFullName: ownerFullName.trim(),
        productCategoryText: productCategoryText.trim(),
        phone: phone.trim(),
        logoUrl: logoUrl || undefined,
        province,
        district,
        village: village.trim(),
        docType,
        docNumber: docNumber.trim(),
        docFrontImageUrl,
        docBackImageUrl: docType === 'id_card' ? docBackImageUrl : undefined,
        docSelfieImageUrl,
        ownerFaceImageUrl,
        bankId,
        bankName: selectedBank.shortName,
        bankAccountName: bankAccountName.trim(),
        bankAccountNumber: bankAccountNumber.replace(/\D/g, ''),
        email: email.trim().toLowerCase(),
      });
      setModalStep('done');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'ບໍ່ສາມາດສົ່ງແບບຟອມສະໝັກຮ້ານຄ້າໄດ້ ກະລຸນາລອງໃໝ່'
      );
      setModalStep('form');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderFieldRejection = (fieldKey: string) => {
    const reason = rejectedMap.get(fieldKey);
    if (!reason) return null;
    return (
      <p className="mt-1 px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-300 text-[11px] font-bold text-rose-700 flex items-start gap-1.5">
        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>ຈຸດທີ່ແອັດມິນແຈ້ງໃຫ້ແກ້ໄຂ: {reason}</span>
      </p>
    );
  };

  // Camera modal config based on active step
  const cameraConfig = (() => {
    if (cameraStep === 'doc_front') {
      return {
        title:
          docType === 'id_card'
            ? 'ຖ່າຍຮູບດ້ານໜ້າບັດປະຈຳຕົວ'
            : 'ຖ່າຍຮູບເອກະສານປະຈຳຕົວ',
        instruction:
          docType === 'id_card'
            ? 'ກະລຸນາຖ່າຍດ້ານໜ້າບັດປະຈຳຕົວ'
            : 'ກະລຸນາຖ່າຍຮູບໃຫ້ຊັດເຈນ ແລະ ຢູ່ໃນກອບທີ່ກຳນົດ',
        guideType: 'card' as const,
        initialFacingMode: 'environment' as const,
        allowCameraSwitch: true,
      };
    }
    if (cameraStep === 'doc_back') {
      return {
        title: 'ຖ່າຍຮູບດ້ານຫຼັງບັດປະຈຳຕົວ',
        instruction: 'ກະລຸນາຖ່າຍດ້ານຫຼັງບັດປະຈຳຕົວ',
        guideType: 'card' as const,
        initialFacingMode: 'environment' as const,
        allowCameraSwitch: true,
      };
    }
    if (cameraStep === 'doc_selfie') {
      return {
        title: 'ຖ່າຍຮູບຄູ່ກັບເອກະສານ (ກ້ອງໜ້າ)',
        instruction: 'ກະລຸນາຖ່າຍຮູບຄູ່ກັບເອກະສານຂອງຕົນເອງ ໃຫ້ພາບຊັດເຈນ',
        guideType: 'proof' as const,
        initialFacingMode: 'user' as const,
        allowCameraSwitch: false,
      };
    }
    return {
      title: 'ຖ່າຍຮູບເຈົ້າຂອງຮ້ານ (ກ້ອງໜ້າ)',
      instruction:
        'ກະລຸນາຖ່າຍໃບໜ້າໃຫ້ຢູ່ໃນກອບ ຫ້າມຢູ່ບ່ອນມືດ ຫ້າມໃສ່ຜ້າປິດປາກ ຫຼື ແວ່ນຕາ',
      guideType: 'face' as const,
      initialFacingMode: 'user' as const,
      allowCameraSwitch: false,
    };
  })();

  const isAlreadyApproved = existingApplication?.status === 'approved';
  const isPending = existingApplication?.status === 'pending';

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C4A6E]/65 backdrop-blur-xs p-3 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-label="ສະໝັກຮ້ານຄ້າ"
      >
        <div className="w-full max-w-3xl bg-white border border-sky-200 rounded-3xl shadow-2xl overflow-hidden max-h-[94vh] flex flex-col">
          {/* Header */}
          <div className="px-5 py-4 bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#2563EB] text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base sm:text-lg font-extrabold truncate">
                  ສະໝັກຮ້ານຄ້າ (ລົງທະບຽນເປີດຮ້ານຂາຍສິນຄ້າ)
                </h2>
                <p className="text-[11px] text-sky-100 truncate">
                  ກວດສອບເອກະສານດ້ວຍກ້ອງສົດ · ອະນຸມັດໂດຍແອັດມິນທັນທີ
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors shrink-0 cursor-pointer"
              aria-label="ປິດໜ້າຕ່າງ"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
            {!currentCustomer ? (
              <div className="p-6 rounded-2xl bg-sky-50 border border-sky-200 text-center space-y-3">
                <p className="text-sm font-bold text-slate-900">
                  ກະລຸນາເຂົ້າສູ່ລະບົບບັນຊີລູກຄ້າກ່ອນສະໝັກຮ້ານຄ້າ
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequireLogin();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
                >
                  ເຂົ້າສູ່ລະບົບ / ລົງທະບຽນ
                </button>
              </div>
            ) : isAlreadyApproved && existingApplication ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border-2 border-emerald-300 space-y-4 text-center">
                <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white mx-auto flex items-center justify-center shadow-sm">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-extrabold text-emerald-950">
                    ຮ້ານຄ້າຂອງທ່ານໄດ້ຮັບການອະນຸມັດແລ້ວ!
                  </h3>
                  <p className="text-xs sm:text-sm text-emerald-800">
                    ຮ້ານ: <strong>{existingApplication.storeName}</strong> · ເຈົ້າຂອງ:{' '}
                    <strong>{existingApplication.ownerFullName}</strong>
                  </p>
                </div>
                <div className="max-w-md mx-auto p-4 rounded-2xl bg-white border border-emerald-200 text-left space-y-1.5 text-xs">
                  <p>
                    <span className="text-slate-500">ລະຫັດຮ້ານຄ້າ (Shop ID):</span>{' '}
                    <strong className="font-mono-tabular text-sm text-sky-700">
                      {existingApplication.approvedShopCode || '-'}
                    </strong>
                  </p>
                  <p>
                    <span className="text-slate-500">ເບີໂທເຂົ້າສູ່ລະບົບ:</span>{' '}
                    <strong className="font-mono-tabular text-slate-900">
                      {existingApplication.phone}
                    </strong>
                  </p>
                  <p className="text-[11px] text-emerald-700 pt-1">
                    ທ່ານສາມາດເຂົ້າສູ່ລະບົບຫຼັງບ້ານໃນໂໝດ &quot;ເຈົ້າຂອງຮ້ານ&quot; ຜ່ານໜ້າໂປຣໄຟລ໌ ໂດຍໃຊ້ເບີໂທ, Shop ID ແລະ ລະຫັດຜ່ານທີ່ແອັດມິນກຳນົດໃຫ້
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
                >
                  ປິດໜ້າຕ່າງ
                </button>
              </div>
            ) : modalStep === 'done' ? (
              <div className="p-6 rounded-2xl bg-sky-50 border-2 border-sky-200 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-sky-600 text-white mx-auto flex items-center justify-center shadow-sm">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-extrabold text-sky-950">
                    ສົ່ງແບບຟອມສະໝັກຮ້ານຄ້າສຳເລັດແລ້ວ!
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    ລະບົບໄດ້ສົ່ງຂໍ້ມູນ ແລະ ຫຼັກຖານຂອງທ່ານໄປຍັງແອັດມິນແລ້ວ ກະລຸນາລໍຖ້າແອັດມິນກວດສອບ ແລະ ຕິດຕໍ່ກັບ. ທ່ານຈະໄດ້ຮັບແຈ້ງເຕືອນທັນທີເມື່ອອະນຸມັດ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
                >
                  ກັບສູ່ໜ້າຫຼັກ
                </button>
              </div>
            ) : modalStep === 'summary' ? (
              /* STEP 1: Summary & Confirmation Modal */
              <div className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200">
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-sky-950">
                    ສະຫຼຸບຂໍ້ມູນການສະໝັກຮ້ານຄ້າ — ກະລຸນາກວດສອບກ່ອນຢືນຢັນ
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    ກວດສອບຄວາມຖືກຕ້ອງຂອງຂໍ້ມູນ ແລະ ຮູບພາບທັງໝົດ ກ່ອນກົດ &quot;ຢືນຢັນ&quot;
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50/70 p-4 rounded-2xl border border-slate-200">
                  <div>
                    <span className="text-slate-500 block">ຊື່ຮ້ານຄ້າ</span>
                    <strong className="text-slate-900 text-sm">{storeName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ຊື່-ນາມສະກຸນເຈົ້າຂອງຮ້ານ</span>
                    <strong className="text-slate-900 text-sm">{ownerFullName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ປະເພດສິນຄ້າທີ່ຈະຂາຍ</span>
                    <strong className="text-slate-900">{productCategoryText}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ເບີໂທລະສັບ</span>
                    <strong className="font-mono-tabular text-slate-900">{phone}</strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 block">ສະຖານທີ່ຕັ້ງຮ້ານ</span>
                    <strong className="text-slate-900">
                      ບ້ານ {village} · {district} · {province}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ເອກະສານປະຈຳຕົວ</span>
                    <strong className="text-slate-900">
                      {DOC_TYPE_OPTIONS.find((d) => d.id === docType)?.label} · {docNumber}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ອີເມວຮ້ານຄ້າ</span>
                    <strong className="text-emerald-700">{email}</strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 block">ບັນຊີທະນາຄານຮັບ-ຈ່າຍ</span>
                    <strong className="text-slate-900">
                      {selectedBank.shortName} · {bankAccountName} ({bankAccountNumber})
                    </strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {docFrontImageUrl && (
                    <div className="p-2 rounded-xl border border-sky-200 bg-white space-y-1">
                      <img
                        src={docFrontImageUrl}
                        alt="ເອກະສານດ້ານໜ້າ"
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <p className="text-[10px] font-bold text-slate-600 text-center">
                        ເອກະສານ (ດ້ານໜ້າ)
                      </p>
                    </div>
                  )}
                  {docType === 'id_card' && docBackImageUrl && (
                    <div className="p-2 rounded-xl border border-sky-200 bg-white space-y-1">
                      <img
                        src={docBackImageUrl}
                        alt="ເອກະສານດ້ານຫຼັງ"
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <p className="text-[10px] font-bold text-slate-600 text-center">
                        ບັດປະຈຳຕົວ (ດ້ານຫຼັງ)
                      </p>
                    </div>
                  )}
                  {docSelfieImageUrl && (
                    <div className="p-2 rounded-xl border border-sky-200 bg-white space-y-1">
                      <img
                        src={docSelfieImageUrl}
                        alt="ຮູບຄູ່ກັບເອກະສານ"
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <p className="text-[10px] font-bold text-slate-600 text-center">
                        ຮູບຄູ່ກັບເອກະສານ
                      </p>
                    </div>
                  )}
                  {ownerFaceImageUrl && (
                    <div className="p-2 rounded-xl border border-sky-200 bg-white space-y-1">
                      <img
                        src={ownerFaceImageUrl}
                        alt="ຮູບເຈົ້າຂອງຮ້ານ"
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <p className="text-[10px] font-bold text-slate-600 text-center">
                        ຮູບໃບໜ້າເຈົ້າຂອງຮ້ານ
                      </p>
                    </div>
                  )}
                </div>

                {/* Exact 3 Summary Buttons: ຢືນຢັນ, ແກ້ໄຂ, ຍົກເລີກ */}
                <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-sky-100">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3 py-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    ຍົກເລີກ
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalStep('form')}
                    className="px-3 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    ແກ້ໄຂ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAgreementKeyword('');
                      setModalStep('agreement');
                    }}
                    className="px-3 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
                  >
                    ຢືນຢັນ
                  </button>
                </div>
              </div>
            ) : modalStep === 'agreement' ? (
              /* STEP 2: Mandatory Lao Agreement typing exact "ຍອມຮັບ" */
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm sm:text-base">
                    <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
                    <span>ຢືນຢັນຂໍ້ຕົກລົງກ່ອນສົ່ງແບບຟອມ</span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-amber-900 leading-relaxed">
                    ຫາກສົ່ງແບບຟອມລົງທະບຽນຮ້ານຄ້າແລ້ວ ທ່ານຍອມຮັບໃຫ້ພະນັກງານຕິດຕໍ່ກັບ ແລະ ດຳເນີນການເປີດຂາຍໃນເວັບໄຊນີ້ຫຼືບໍ່?
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    ກະລຸນາພິມຄຳວ່າ{' '}
                    <span className="text-sky-700 font-extrabold">&quot;ຍອມຮັບ&quot;</span>{' '}
                    ລົງໃນຊ່ອງດ້ານລຸ່ມເພື່ອຢືນຢັນການສົ່ງແບບຟອມ
                  </label>
                  <input
                    type="text"
                    value={agreementKeyword}
                    onChange={(e) => setAgreementKeyword(e.target.value)}
                    placeholder="ພິມຄຳວ່າ: ຍອມຮັບ"
                    className={`w-full px-4 py-3 text-sm font-bold rounded-xl border-2 focus:outline-none ${
                      agreementKeyword.trim() === 'ຍອມຮັບ'
                        ? 'border-emerald-500 bg-emerald-50/40 text-emerald-900'
                        : 'border-sky-200 bg-white text-slate-900 focus:border-sky-500'
                    }`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalStep('summary')}
                    className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    ກັບຄືນ
                  </button>
                  <button
                    type="button"
                    disabled={agreementKeyword.trim() !== 'ຍອມຮັບ' || isSubmitting}
                    onClick={handleFinalSubmit}
                    className="px-4 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
                  >
                    {isSubmitting ? 'ກຳລັງສົ່ງຂໍ້ມູນ...' : 'ຢືນຢັນສົ່ງແບບຟອມສະໝັກຮ້ານຄ້າ'}
                  </button>
                </div>
              </div>
            ) : (
              /* MAIN REGISTRATION FORM */
              <form onSubmit={handleProceedToSummary} className="space-y-5">
                {isPending && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-xs text-amber-900 font-semibold flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold text-amber-950">
                        ຄຳຂໍສະໝັກຮ້ານ &quot;{existingApplication?.storeName}&quot; ຢູ່ລະຫວ່າງລໍຖ້າແອັດມິນກວດສອບອະນຸມັດ
                      </p>
                      <p className="mt-0.5">
                        ທ່ານສາມາດກວດສອບ ຫຼື ແກ້ໄຂຂໍ້ມູນແລ້ວສົ່ງໃໝ່ໄດ້ຫາກຕ້ອງການປັບປຸງ
                      </p>
                    </div>
                  </div>
                )}

                {existingApplication?.status === 'rejected' && (
                  <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-xs text-rose-900 space-y-2">
                    <p className="font-extrabold text-rose-950 flex items-center gap-1.5 text-sm">
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>ຄຳຂໍສະໝັກຮ້ານຄ້າຖືກປະຕິເສດ — ກະລຸນາແກ້ໄຂຈຸດທີ່ແຈ້ງແລ້ວສົ່ງໃໝ່</span>
                    </p>
                    {existingApplication.adminNote && (
                      <p className="font-semibold text-rose-800">
                        ໝາຍເຫດແອັດມິນ: {existingApplication.adminNote}
                      </p>
                    )}
                    {(existingApplication.rejectedFields || []).length > 0 && (
                      <ul className="list-disc list-inside space-y-0.5 text-rose-800 font-semibold">
                        {(existingApplication.rejectedFields || []).map((rf) => (
                          <li key={rf.fieldKey}>
                            <strong>{rf.fieldLabel}:</strong> {rf.reason}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {formError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-xs font-bold text-rose-800">
                    {formError}
                  </div>
                )}

                {/* Section 1: Basic Store Info */}
                <div className="p-4 rounded-2xl bg-[#F8FCFF] border border-sky-100 space-y-3.5">
                  <h3 className="text-xs font-extrabold text-sky-900 flex items-center gap-1.5">
                    <Store className="w-4 h-4 text-sky-600" />
                    <span>1. ຂໍ້ມູນຮ້ານຄ້າ ແລະ ເຈົ້າຂອງຮ້ານ</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ຊື່ຮ້ານ *
                      </label>
                      <input
                        type="text"
                        required
                        value={storeName}
                        onChange={(e) => setStoreName(e.target.value)}
                        placeholder="ຫ້າມໃຊ້ຄຳຫຍາບ"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-white focus:outline-none ${
                          rejectedMap.has('storeName') || containsProfanity(storeName)
                            ? 'border-rose-400 ring-1 ring-rose-200'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                      <p className="text-[11px] text-slate-500 mt-1">
                        ໝາຍເຫດ: ຫ້າມໃຊ້ຄຳຫຍາບຄາຍ ຫຼື ຊື່ທີ່ບໍ່ເໝາະສົມ
                      </p>
                      {renderFieldRejection('storeName')}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ຊື່ ແລະ ນາມສະກຸນເຈົ້າຂອງຮ້ານ *
                      </label>
                      <input
                        type="text"
                        required
                        value={ownerFullName}
                        onChange={(e) => setOwnerFullName(e.target.value)}
                        placeholder="ຊື່-ນາມສະກຸນຈິງ ໃຫ້ຕົງກັບເອກະສານ ແລະ ບັນຊີທະນາຄານ"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-white focus:outline-none ${
                          rejectedMap.has('ownerFullName')
                            ? 'border-rose-400 ring-1 ring-rose-200'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                      <p className="text-[11px] text-amber-700 font-semibold mt-1">
                        ຕ້ອງຕົງກັບຊື່ໃນເອກະສານປະຈຳຕົວ ແລະ ຊື່ບັນຊີທະນາຄານ
                      </p>
                      {renderFieldRejection('ownerFullName')}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ປະເພດສິນຄ້າທີ່ຈະຂາຍ *
                      </label>
                      <input
                        type="text"
                        required
                        value={productCategoryText}
                        onChange={(e) => setProductCategoryText(e.target.value)}
                        placeholder="ເຊັ່ນ: ເສື້ອຜ້າແຟຊັ່ນ, ອຸປະກອນໄອທີ, ເຄື່ອງໃຊ້ໃນເຮືອນ..."
                        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-white focus:outline-none ${
                          rejectedMap.has('productCategoryText')
                            ? 'border-rose-400 ring-1 ring-rose-200'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                      {renderFieldRejection('productCategoryText')}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ເບີໂທລະສັບ *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="020xxxxxxxx"
                          className={`w-full pl-9 pr-3.5 py-2.5 text-sm font-mono-tabular rounded-xl border bg-white focus:outline-none ${
                            rejectedMap.has('phone')
                              ? 'border-rose-400 ring-1 ring-rose-200'
                              : 'border-sky-200 focus:border-sky-500'
                          }`}
                        />
                      </div>
                      {renderFieldRejection('phone')}
                    </div>
                  </div>

                  {/* Store Logo Upload (File upload allowed for logo only) */}
                  <div className="pt-1">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      ໂລໂກ້ຮ້ານ (ອັບໂຫຼດຮູບພາບໄດ້)
                    </label>
                    <input
                      ref={logoFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 rounded-2xl border-2 border-sky-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                        {logoUrl ? (
                          <img
                            src={logoUrl}
                            alt="ໂລໂກ້ຮ້ານ"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Store className="w-6 h-6 text-sky-400" />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => logoFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-xs font-bold text-sky-800 cursor-pointer"
                      >
                        <ImagePlus className="w-4 h-4 text-sky-600" />
                        <span>{logoUrl ? 'ປ່ຽນຮູບໂລໂກ້ຮ້ານ' : 'ອັບໂຫຼດໂລໂກ້ຮ້ານ'}</span>
                      </button>
                    </div>
                    {renderFieldRejection('logoUrl')}
                  </div>
                </div>

                {/* Section 2: Cascading Shop Location */}
                <div className="p-4 rounded-2xl bg-[#F8FCFF] border border-sky-100 space-y-3">
                  <h3 className="text-xs font-extrabold text-sky-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-sky-600" />
                    <span>2. ສະຖານທີ່ຕັ້ງຮ້ານ (ເລືອກແຂວງ → ເລືອກເມືອງ → ຊື່ບ້ານ)</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ແຂວງ *
                      </label>
                      <select
                        value={province}
                        onChange={(e) => {
                          setProvince(e.target.value);
                          setDistrict('');
                          setVillage('');
                          setLocationConfirmed(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                      >
                        <option value="">-- ເລືອກແຂວງ --</option>
                        {LAO_PROVINCE_DISTRICTS.map((p) => (
                          <option key={p.province} value={p.province}>
                            {p.province}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ເມືອງ *
                      </label>
                      <select
                        value={district}
                        disabled={!province}
                        onChange={(e) => {
                          setDistrict(e.target.value);
                          setLocationConfirmed(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-sm bg-white disabled:bg-slate-100 border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                      >
                        <option value="">
                          {province ? '-- ເລືອກເມືອງ --' : '-- ເລືອກແຂວງກ່ອນ --'}
                        </option>
                        {districtsForProvince.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Village Input reveals after District is selected */}
                  {province && district && (
                    <div className="p-3 rounded-xl bg-white border border-sky-200 space-y-2.5">
                      <label className="block text-xs font-bold text-slate-700">
                        ຊື່ບ້ານ *
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={village}
                          onChange={(e) => {
                            setVillage(e.target.value);
                            setLocationConfirmed(false);
                          }}
                          placeholder="ປ້ອນຊື່ບ້ານທີ່ຕັ້ງຮ້ານ..."
                          className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                        />
                        <button
                          type="button"
                          disabled={!village.trim()}
                          onClick={() => setLocationConfirmed(true)}
                          className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>ບັນທຶກທີ່ຕັ້ງ</span>
                        </button>
                      </div>
                      {locationConfirmed && (
                        <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            ບັນທຶກທີ່ຕັ້ງແລ້ວ: ບ້ານ {village}, {district}, {province}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                  {renderFieldRejection('location')}
                </div>

                {/* Section 3: Identity Document + Mandatory Live Camera Captures */}
                <div className="p-4 rounded-2xl bg-[#F8FCFF] border border-sky-100 space-y-3.5">
                  <h3 className="text-xs font-extrabold text-sky-900 flex items-center gap-1.5">
                    <FileCheck2 className="w-4 h-4 text-sky-600" />
                    <span>3. ເອກະສານປະຈຳຕົວ ແລະ ຖ່າຍຮູບຢືນຢັນ (ບັງຄັບຖ່າຍກ້ອງສົດເທົ່ານັ້ນ)</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ປະເພດເອກະສານປະຈຳຕົວ *
                      </label>
                      <select
                        value={docType}
                        onChange={(e) => {
                          const next = e.target.value as KycDocumentType;
                          setDocType(next);
                          setDocFrontImageUrl('');
                          setDocBackImageUrl('');
                        }}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                      >
                        {DOC_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ເລກທີ່ເອກະສານ *
                      </label>
                      <input
                        type="text"
                        required
                        value={docNumber}
                        onChange={(e) => setDocNumber(e.target.value)}
                        placeholder="ປ້ອນເລກທີ່ເອກະສານ..."
                        className={`w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border rounded-xl focus:outline-none ${
                          rejectedMap.has('docNumber')
                            ? 'border-rose-400 ring-1 ring-rose-200'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                      {renderFieldRejection('docNumber')}
                    </div>
                  </div>

                  {/* Capture 1: Document Photo (Front + Back if ID card; Front only otherwise) */}
                  <div className="p-3.5 rounded-xl bg-white border border-sky-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">
                          ຖ່າຍຮູບເອກະສານ ({DOC_TYPE_OPTIONS.find((d) => d.id === docType)?.label}) *
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {docType === 'id_card'
                            ? 'ຖ່າຍດ້ານໜ້າ ແລ້ວຖ່າຍດ້ານຫຼັງບັດປະຈຳຕົວ (ຫ້າມອັບໂຫຼດຈາກຄັງຮູບ)'
                            : 'ຖ່າຍດ້ານໜ້າເອກະສານໃຫ້ຊັດເຈນ ແລະ ຢູ່ໃນກອບ (ຫ້າມອັບໂຫຼດຈາກຄັງຮູບ)'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCameraStep('doc_front')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>
                          {docFrontImageUrl ? 'ຖ່າຍຮູບເອກະສານໃໝ່' : 'ເປີດກ້ອງຖ່າຍເອກະສານ'}
                        </span>
                      </button>
                    </div>

                    {(docFrontImageUrl || docBackImageUrl) && (
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        {docFrontImageUrl && (
                          <div className="space-y-1">
                            <img
                              src={docFrontImageUrl}
                              alt="ດ້ານໜ້າເອກະສານ"
                              className="w-full h-28 object-cover rounded-xl border border-emerald-300"
                            />
                            <p className="text-[11px] font-bold text-emerald-700 text-center">
                              ✓ ດ້ານໜ້າ
                            </p>
                          </div>
                        )}
                        {docType === 'id_card' && (
                          <div className="space-y-1">
                            {docBackImageUrl ? (
                              <>
                                <img
                                  src={docBackImageUrl}
                                  alt="ດ້ານຫຼັງບັດ"
                                  className="w-full h-28 object-cover rounded-xl border border-emerald-300"
                                />
                                <p className="text-[11px] font-bold text-emerald-700 text-center">
                                  ✓ ດ້ານຫຼັງ
                                </p>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setCameraStep('doc_back')}
                                className="w-full h-28 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50 text-amber-800 text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer"
                              >
                                <Camera className="w-5 h-5" />
                                <span>ຖ່າຍດ້ານຫຼັງບັດ</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                    {renderFieldRejection('docFrontImageUrl')}
                    {renderFieldRejection('docBackImageUrl')}
                  </div>

                  {/* Capture 2: Selfie with Document (Front Camera Only) */}
                  <div className="p-3.5 rounded-xl bg-white border border-sky-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">
                          ຖ່າຍຮູບຄູ່ກັບເອກະສານ (ກ້ອງໜ້າເທົ່ານັ້ນ) *
                        </p>
                        <p className="text-[11px] text-slate-500">
                          ກະລຸນາຖ່າຍຮູບຄູ່ກັບເອກະສານຂອງຕົນເອງ ໃຫ້ພາບຊັດເຈນ
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCameraStep('doc_selfie')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>
                          {docSelfieImageUrl ? 'ຖ່າຍຮູບຄູ່ໃໝ່' : 'ເປີດກ້ອງໜ້າຖ່າຍຮູບຄູ່'}
                        </span>
                      </button>
                    </div>
                    {docSelfieImageUrl && (
                      <img
                        src={docSelfieImageUrl}
                        alt="ຮູບຄູ່ກັບເອກະສານ"
                        className="w-40 h-28 object-cover rounded-xl border border-emerald-300"
                      />
                    )}
                    {renderFieldRejection('docSelfieImageUrl')}
                  </div>

                  {/* Capture 3: Owner Face Photo (Front Camera Only, Face Frame) */}
                  <div className="p-3.5 rounded-xl bg-white border border-sky-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-sky-600" />
                          <span>ຮູບເຈົ້າຂອງຮ້ານ (ຖ່າຍໃບໜ້າກ້ອງໜ້າເທົ່ານັ້ນ) *</span>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          ກະລຸນາຖ່າຍໃບໜ້າໃຫ້ຢູ່ໃນກອບ ຫ້າມຢູ່ບ່ອນມືດ ຫ້າມໃສ່ຜ້າປິດປາກ ຫຼື ແວ່ນຕາ
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCameraStep('owner_face')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>
                          {ownerFaceImageUrl ? 'ຖ່າຍໃບໜ້າໃໝ່' : 'ເປີດກ້ອງໜ້າສະແກນໃບໜ້າ'}
                        </span>
                      </button>
                    </div>
                    {ownerFaceImageUrl && (
                      <img
                        src={ownerFaceImageUrl}
                        alt="ຮູບເຈົ້າຂອງຮ້ານ"
                        className="w-32 h-32 object-cover rounded-2xl border border-emerald-300"
                      />
                    )}
                    {renderFieldRejection('ownerFaceImageUrl')}
                  </div>
                </div>

                {/* Section 4: Bank Account + Real-Time Email Validation */}
                <div className="p-4 rounded-2xl bg-[#F8FCFF] border border-sky-100 space-y-3.5">
                  <h3 className="text-xs font-extrabold text-sky-900 flex items-center gap-1.5">
                    <Landmark className="w-4 h-4 text-sky-600" />
                    <span>4. ບັນຊີລາຍຮັບ-ລາຍຈ່າຍ ແລະ ອີເມວຮ້ານຄ້າ</span>
                  </h3>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      ເລືອກທະນາຄານ (4 ທະນາຄານຫຼັກໃນລາວ) *
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {CUSTOMER_BANK_OPTIONS.map((bank) => {
                        const active = bankId === bank.id;
                        return (
                          <button
                            key={bank.id}
                            type="button"
                            onClick={() => setBankId(bank.id)}
                            className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                              active
                                ? 'border-sky-600 bg-sky-50 ring-1 ring-sky-400'
                                : 'border-sky-100 bg-white hover:border-sky-300'
                            }`}
                          >
                            <BankLogo bankId={bank.id} className="w-7 h-7 shrink-0" />
                            <span className="text-xs font-bold text-slate-800 truncate">
                              {bank.shortName}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ຊື່ບັນຊີທະນາຄານ *
                      </label>
                      <input
                        type="text"
                        required
                        value={bankAccountName}
                        onChange={(e) => setBankAccountName(e.target.value)}
                        placeholder="ຊື່ບັນຊີຕ້ອງຕົງກັບເອກະສານທີ່ຍື່ນ"
                        className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl focus:outline-none ${
                          rejectedMap.has('bankAccount')
                            ? 'border-rose-400 ring-1 ring-rose-200'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                      <p className="text-[11px] text-amber-700 font-semibold mt-1">
                        ຊື່ບັນຊີທະນາຄານຕ້ອງຕົງກັບຊື່ເຈົ້າຂອງຮ້ານໃນເອກະສານທີ່ຍື່ນ
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ເລກບັນຊີທະນາຄານ *
                      </label>
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        value={bankAccountNumber}
                        onChange={(e) =>
                          setBankAccountNumber(e.target.value.replace(/[^0-9\s-]/g, ''))
                        }
                        placeholder="ປ້ອນເລກບັນຊີທະນາຄານ..."
                        className={`w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border rounded-xl focus:outline-none ${
                          rejectedMap.has('bankAccount')
                            ? 'border-rose-400 ring-1 ring-rose-200'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                    </div>
                  </div>
                  {renderFieldRejection('bankAccount')}

                  {/* Real-time Email Validation (Red border invalid / Green border valid) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      ອີເມວຮ້ານຄ້າ (ກວດສອບຄວາມຖືກຕ້ອງອັດຕະໂນມັດ) *
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="shopname@gmail.com"
                        className={`w-full pl-9 pr-10 py-2.5 text-sm rounded-xl border-2 bg-white focus:outline-none transition-colors ${
                          emailCheck.status === 'invalid' || rejectedMap.has('email')
                            ? 'border-rose-500 bg-rose-50/40 text-rose-900 focus:border-rose-600'
                            : emailCheck.status === 'valid'
                            ? 'border-emerald-500 bg-emerald-50/30 text-emerald-950 focus:border-emerald-600'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                      {emailCheck.status === 'valid' && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" />
                      )}
                      {emailCheck.status === 'invalid' && (
                        <XCircle className="w-4 h-4 text-rose-600 absolute right-3 top-1/2 -translate-y-1/2" />
                      )}
                    </div>
                    {emailCheck.status === 'invalid' && (
                      <p className="mt-1 text-[11px] font-bold text-rose-600">
                        {emailCheck.message}
                      </p>
                    )}
                    {emailCheck.status === 'valid' && (
                      <p className="mt-1 text-[11px] font-bold text-emerald-700">
                        ✓ ອີເມວຖືກຕ້ອງ ສາມາດໃຊ້ງານໄດ້
                      </p>
                    )}
                    {renderFieldRejection('email')}
                  </div>
                </div>

                {/* Submit to Summary Step */}
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    ຍົກເລີກ
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
                  >
                    ກວດສອບຂໍ້ມູນ ແລະ ດຳເນີນການຕໍ່
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Live Camera Modal (Strictly No File Upload) */}
      <LiveCameraCaptureModal
        isOpen={cameraStep !== null}
        title={cameraConfig.title}
        instructionText={cameraConfig.instruction}
        guideType={cameraConfig.guideType}
        initialFacingMode={cameraConfig.initialFacingMode}
        allowCameraSwitch={cameraConfig.allowCameraSwitch}
        onCapture={handleCameraCaptured}
        onClose={() => setCameraStep(null)}
      />
    </>
  );
};
