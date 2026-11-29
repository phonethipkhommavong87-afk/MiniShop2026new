import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  FileText,
  Globe,
  Lock,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  AppLanguage,
  CustomerBankId,
  CustomerKycData,
  CustomerProfile,
  KycDocumentType,
} from '../types/shop';
import { searchWorldCountries, WorldCountry } from '../data/countries';
import { BankLogo, CUSTOMER_BANK_OPTIONS } from './BankLogos';
import { PageNavBar } from './PageNavBar';
import { compressImageFileToDataUrl } from '../utils/safeImage';

interface KycVerificationViewProps {
  currentCustomer: CustomerProfile | null;
  language: AppLanguage;
  onSubmitKyc: (kycData: CustomerKycData) => void;
  onBack: () => void;
  onGoHome: () => void;
}

const DOC_TYPES: Array<{ id: KycDocumentType; label: string }> = [
  { id: 'id_card', label: 'บัตรประชาชน' },
  { id: 'passport', label: 'พาสปอร์ต' },
  { id: 'family_book', label: 'สำมะโนครัว' },
  { id: 'driver_license', label: 'ใบขับขี่' },
];

const DIGIT_REGEX = /[0-9\u0ED0-\u0ED9\u0E50-\u0E59]/;
const NON_DIGIT_REGEX = /[^0-9]/;

export const KycVerificationView: React.FC<KycVerificationViewProps> = ({
  currentCustomer,
  language,
  onSubmitKyc,
  onBack,
  onGoHome,
}) => {
  const existingKyc = currentCustomer?.kyc;
  const isVerifiedLocked = existingKyc?.status === 'verified' && existingKyc.locked;

  // Step fields
  const [fullName, setFullName] = useState(currentCustomer?.fullName || '');
  const [docType, setDocType] = useState<KycDocumentType | ''>('');
  const [docDropdownOpen, setDocDropdownOpen] = useState(false);
  const [docNumber, setDocNumber] = useState('');

  // Document selfie (Upload OR Camera)
  const [docSelfiePhotoUrl, setDocSelfiePhotoUrl] = useState('');
  const docUploadRef = useRef<HTMLInputElement | null>(null);
  const docCameraInputRef = useRef<HTMLInputElement | null>(null);

  // Live Face Scan ONLY (strictly camera stream, NO gallery upload!)
  const [liveFacePhotoUrl, setLiveFacePhotoUrl] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Bank Binding (Warning + 4 banks hiding unselected + Name letters-only + Number digits-only + Confirm)
  const [selectedBankId, setSelectedBankId] = useState<CustomerBankId | ''>('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankConfirmed, setBankConfirmed] = useState(false);

  // Personal info
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | ''>('');
  const [age, setAge] = useState('');
  const [addressVillage, setAddressVillage] = useState('');
  const [addressDistrict, setAddressDistrict] = useState('');
  const [addressProvince, setAddressProvince] = useState('');
  const [religion, setReligion] = useState('');

  // Multilingual world country search
  const [countryQuery, setCountryQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<WorldCountry | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Stop live camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Auto-calculate age when birthDate changes
  useEffect(() => {
    if (!birthDate) return;
    const dob = new Date(birthDate);
    if (Number.isNaN(dob.getTime())) return;
    const today = new Date();
    let years = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      years -= 1;
    }
    if (years >= 0 && years <= 120) {
      setAge(String(years));
    }
  }, [birthDate]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startLiveFaceCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'เบราว์เซอร์นี้ไม่รองรับการเปิดกล้องสด กรุณาเปิดผ่านเบราว์เซอร์มือถือหรืออุปกรณ์ที่มีกล้อง'
        );
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      setCameraError(
        'ไม่สามารถเข้าถึงกล้องได้ กรุณาอนุญาตสิทธิ์การใช้กล้องเพื่อสแกนใบหน้าแบบสด'
      );
    }
  };

  const captureLiveFace = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setLiveFacePhotoUrl(dataUrl);
    stopCamera();
  };

  const handleDocSelfieUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 900, 0.85);
      setDocSelfiePhotoUrl(dataUrl);
    } catch {
      setErrorMsg('ไม่สามารถอ่านไฟล์รูปภาพได้ กรุณาลองใหม่');
    }
  };

  const selectedBank = CUSTOMER_BANK_OPTIONS.find((b) => b.id === selectedBankId) || null;
  const hasDigitsInBankName = DIGIT_REGEX.test(bankAccountName);
  const isBankNameValid = bankAccountName.trim().length >= 2 && !hasDigitsInBankName;
  const hasNonDigitsInBankNum =
    bankAccountNumber.length > 0 && NON_DIGIT_REGEX.test(bankAccountNumber);
  const isBankNumValid =
    bankAccountNumber.trim().length >= 6 && !NON_DIGIT_REGEX.test(bankAccountNumber.trim());

  const countryResults = useMemo(
    () => (selectedCountry ? [] : searchWorldCountries(countryQuery)),
    [countryQuery, selectedCountry]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim()) {
      setErrorMsg('กรุณากรอกชื่อ-นามสกุลจริง');
      return;
    }
    if (!docType || !docNumber.trim()) {
      setErrorMsg('กรุณาเลือกประเภทเอกสารและกรอกเลขที่เอกสารให้ครบถ้วน');
      return;
    }
    if (!docSelfiePhotoUrl) {
      setErrorMsg('กรุณาอัปโหลดหรือถ่ายรูปภาพยืนยันตัวตนคู่กับเอกสาร');
      return;
    }
    if (!liveFacePhotoUrl) {
      setErrorMsg('กรุณาสแกนใบหน้าแบบสดผ่านกล้องก่อนยืนยัน');
      return;
    }
    if (!selectedBank || !isBankNameValid || !isBankNumValid || !bankConfirmed) {
      setErrorMsg('กรุณาผูกและกดยืนยันบัญชีธนาคารจริงให้เรียบร้อย');
      return;
    }
    if (!birthDate || !gender || !age || Number(age) < 12) {
      setErrorMsg('กรุณากรอกวันเดือนปีเกิด เพศ และอายุให้ถูกต้อง');
      return;
    }
    if (!addressVillage.trim() || !addressDistrict.trim() || !addressProvince.trim()) {
      setErrorMsg('กรุณากรอกที่อยู่ปัจจุบัน (บ้าน เมือง แขวง) ให้ครบถ้วน');
      return;
    }
    if (!religion.trim()) {
      setErrorMsg('กรุณากรอกศาสนา');
      return;
    }
    if (!selectedCountry) {
      setErrorMsg('กรุณาค้นหาและกดเลือกประเทศ/สัญชาติจากรายการที่แสดง');
      return;
    }

    const kycRecord: CustomerKycData = {
      status: 'verified',
      fullName: fullName.trim(),
      docType,
      docNumber: docNumber.trim(),
      docSelfiePhotoUrl,
      liveFacePhotoUrl,
      bankId: selectedBank.id,
      bankName: selectedBank.shortName,
      bankAccountName: bankAccountName.trim(),
      bankAccountNumber: bankAccountNumber.trim(),
      birthDate,
      gender,
      age: Number(age),
      addressVillage: addressVillage.trim(),
      addressDistrict: addressDistrict.trim(),
      addressProvince: addressProvince.trim(),
      religion: religion.trim(),
      countryCode: selectedCountry.code,
      countryLabel: `${selectedCountry.th} / ${selectedCountry.lo} (${selectedCountry.en})`,
      verifiedAt: new Date().toLocaleString('th-TH', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
      locked: true,
    };

    onSubmitKyc(kycRecord);
  };

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-16 min-h-[65vh] space-y-5">
      {/* Header + PageNavBar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-sky-950">
              ยืนยันตัวตน (KYC)
            </h1>
            <p className="text-xs text-slate-500">
              ยืนยันตัวตนเพื่อความปลอดภัยของบัญชีและผูกบัญชีธนาคารจริง
            </p>
          </div>
        </div>

        <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
      </div>

      {/* Category 4.4: Once Verified, Lock Re-Submission & Self-Edits */}
      {isVerifiedLocked && existingKyc ? (
        <div className="bg-white border-2 border-emerald-200 rounded-3xl p-6 sm:p-8 space-y-5 shadow-sm">
          <div className="flex items-center gap-3.5 pb-4 border-b border-emerald-100">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                <h2 className="font-display text-lg font-extrabold text-emerald-900">
                  ยืนยันสำเร็จ
                </h2>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                ยืนยันตัวตนเมื่อ: {existingKyc.verifiedAt}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
            <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed font-semibold">
              ระบบได้ล็อกข้อมูลยืนยันตัวตนและบัญชีธนาคารของคุณเรียบร้อยแล้ว ไม่สามารถยื่นยืนยันตัวตนซ้ำหรือแก้ไขด้วยตนเองได้ หากต้องการเปลี่ยนแปลงข้อมูลกรุณาติดต่อแอดมินผ่านแชตศูนย์บริการ
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-sky-50/50 border border-sky-100 rounded-2xl p-4">
            <div>
              <span className="text-slate-500">ชื่อ-นามสกุลจริง:</span>
              <p className="font-bold text-slate-900 mt-0.5">{existingKyc.fullName}</p>
            </div>
            <div>
              <span className="text-slate-500">เอกสารยืนยันตัวตน:</span>
              <p className="font-bold text-slate-900 mt-0.5 font-mono-tabular">
                {DOC_TYPES.find((d) => d.id === existingKyc.docType)?.label} ·{' '}
                {existingKyc.docNumber}
              </p>
            </div>
            <div>
              <span className="text-slate-500">บัญชีธนาคารที่ผูก (ถาวร):</span>
              <p className="font-bold text-slate-900 mt-0.5">
                {existingKyc.bankName} · {existingKyc.bankAccountName}
              </p>
              <p className="font-mono-tabular text-sky-700 font-bold">
                {existingKyc.bankAccountNumber}
              </p>
            </div>
            <div>
              <span className="text-slate-500">สัญชาติ / ประเทศ:</span>
              <p className="font-bold text-slate-900 mt-0.5">{existingKyc.countryLabel}</p>
            </div>
            <div>
              <span className="text-slate-500">เพศ / อายุ / วันเกิด:</span>
              <p className="font-bold text-slate-900 mt-0.5">
                {existingKyc.gender === 'male' ? 'เพศชาย' : 'เพศหญิง'} · {existingKyc.age} ปี ({existingKyc.birthDate})
              </p>
            </div>
            <div>
              <span className="text-slate-500">ที่อยู่ปัจจุบัน / ศาสนา:</span>
              <p className="font-bold text-slate-900 mt-0.5">
                บ้าน {existingKyc.addressVillage}, เมือง {existingKyc.addressDistrict}, แขวง {existingKyc.addressProvince} · {existingKyc.religion}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Section 1: Real Name + ID Document */}
          <div className="bg-white border border-sky-100 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-sky-950 flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-600" />
              <span>1. ข้อมูลชื่อจริงและเอกสารยืนยันตัวตน</span>
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                ชื่อ-นามสกุลจริง *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="กรอกชื่อ-นามสกุลจริงตามเอกสารราชการ"
                className="w-full px-3.5 py-2.5 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Dropdown 4 ID choices — once picked, hide other choices */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-800">
                เลือกเอกสารยืนยันตัวตน *
              </label>

              {!docType ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setDocDropdownOpen((o) => !o)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6FBFE] border border-sky-200 rounded-xl flex items-center justify-between text-slate-700 font-semibold hover:border-sky-400"
                  >
                    <span>-- กดเลือกเอกสารยืนยันตัวตน (4 ตัวเลือก) --</span>
                    <ChevronDown className="w-4 h-4 text-sky-600" />
                  </button>

                  {docDropdownOpen && (
                    <div className="mt-1.5 bg-white border border-sky-200 rounded-2xl shadow-lg divide-y divide-sky-50 overflow-hidden">
                      {DOC_TYPES.map((dt) => (
                        <button
                          key={dt.id}
                          type="button"
                          onClick={() => {
                            setDocType(dt.id);
                            setDocDropdownOpen(false);
                          }}
                          className="w-full px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:bg-sky-50 hover:text-sky-800 transition-colors"
                        >
                          {dt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3 p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-950">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        เอกสารที่เลือก: {DOC_TYPES.find((d) => d.id === docType)?.label}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDocType('');
                        setDocNumber('');
                      }}
                      className="text-[11px] font-semibold text-sky-700 hover:underline"
                    >
                      เปลี่ยนเอกสาร
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      เลขที่{DOC_TYPES.find((d) => d.id === docType)?.label} (รองรับตัวอักษร ตัวเลข และสัญลักษณ์) *
                    </label>
                    <input
                      type="text"
                      required
                      value={docNumber}
                      onChange={(e) => setDocNumber(e.target.value)}
                      placeholder="เช่น P1234567 / 01-23456789"
                      className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Selfie with Document (Upload OR Camera) */}
            <div className="space-y-2 pt-2 border-t border-sky-100">
              <label className="block text-xs font-bold text-slate-800">
                รูปถ่ายยืนยันตัวตนคู่กับเอกสาร (อัปโหลดรูป หรือ ถ่ายภาพจากกล้อง) *
              </label>

              <input
                ref={docUploadRef}
                type="file"
                accept="image/*"
                onChange={handleDocSelfieUpload}
                className="hidden"
              />
              <input
                ref={docCameraInputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handleDocSelfieUpload}
                className="hidden"
              />

              {docSelfiePhotoUrl ? (
                <div className="relative rounded-2xl border-2 border-emerald-400 bg-slate-50 p-2">
                  <img
                    src={docSelfiePhotoUrl}
                    alt="Document Selfie"
                    className="w-full max-h-56 object-contain rounded-xl bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setDocSelfiePhotoUrl('')}
                    className="mt-2 w-full py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg"
                  >
                    เปลี่ยนรูปถ่ายเอกสาร
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => docUploadRef.current?.click()}
                    className="py-3.5 px-3 rounded-xl border-2 border-dashed border-sky-300 bg-sky-50/50 hover:bg-sky-50 text-xs font-bold text-sky-900 flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4 text-sky-600" />
                    <span>อัปโหลดรูปภาพ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => docCameraInputRef.current?.click()}
                    className="py-3.5 px-3 rounded-xl border-2 border-dashed border-cyan-300 bg-cyan-50/50 hover:bg-cyan-50 text-xs font-bold text-cyan-900 flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4 text-cyan-600" />
                    <span>ถ่ายภาพจากกล้อง</span>
                  </button>
                </div>
              )}
            </div>

            {/* Live Face Scan ONLY — Strictly NO gallery file upload! */}
            <div className="space-y-2.5 pt-2 border-t border-sky-100">
              <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <ScanFace className="w-4 h-4 text-indigo-600" />
                <span>สแกนใบหน้าแบบสด (เปิดกล้องเท่านั้น — ห้ามเลือกรูปจากอัลบั้ม) *</span>
              </label>

              {liveFacePhotoUrl ? (
                <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50/40 p-3 space-y-2">
                  <img
                    src={liveFacePhotoUrl}
                    alt="Live Face Scan"
                    className="w-48 h-48 mx-auto object-cover rounded-2xl border border-emerald-200"
                  />
                  <div className="flex items-center justify-center gap-2 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>สแกนใบหน้าสดสำเร็จ</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLiveFacePhotoUrl('');
                      void startLiveFaceCamera();
                    }}
                    className="w-full py-2 text-xs font-semibold text-sky-800 bg-white border border-sky-200 rounded-xl hover:bg-sky-50 inline-flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>สแกนใบหน้าใหม่อีกครั้ง</span>
                  </button>
                </div>
              ) : cameraActive ? (
                <div className="rounded-2xl border-2 border-sky-400 bg-slate-950 p-3 space-y-3 text-center">
                  <div className="relative mx-auto w-60 h-60 rounded-full overflow-hidden border-4 border-cyan-400 shadow-lg">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover scale-x-[-1]"
                    />
                  </div>
                  <p className="text-xs text-cyan-200 font-medium">
                    กรุณาวางใบหน้าให้อยู่กึ่งกลางกรอบ แล้วกดถ่ายสแกนสด
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-4 py-2 rounded-xl bg-white/15 text-white text-xs font-semibold"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="button"
                      onClick={captureLiveFace}
                      className="px-5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5"
                    >
                      <Camera className="w-4 h-4" />
                      <span>จับภาพใบหน้าสด</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => void startLiveFaceCamera()}
                    className="w-full py-4 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xs"
                  >
                    <ScanFace className="w-5 h-5" />
                    <span>เปิดกล้องสแกนใบหน้าแบบสด</span>
                  </button>
                  {cameraError && (
                    <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                      {cameraError}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Bind Real Bank Account (Replaces old profile bank & locks forever) */}
          <div className="bg-white border border-sky-100 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="space-y-1.5">
              <h2 className="text-sm font-bold text-sky-950">
                2. ผูกบัญชีธนาคารจริง
              </h2>
              <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>เมื่อผูกแล้วจะไม่สามารถเปลี่ยนแปลงได้</span>
              </div>
            </div>

            {!selectedBank ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  เลือกธนาคารหลัก (เลือกแล้วจะซ่อนธนาคารอื่นทันที):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CUSTOMER_BANK_OPTIONS.map((bank) => (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => {
                        setSelectedBankId(bank.id);
                        setBankConfirmed(false);
                      }}
                      className="p-3 rounded-2xl border-2 border-sky-100 hover:border-sky-400 bg-white hover:bg-sky-50/50 flex items-center gap-3 text-left transition-all"
                    >
                      <BankLogo bankId={bank.id} className="w-10 h-10 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">{bank.shortName}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {bank.fullName[language]}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3 p-4 rounded-2xl bg-sky-50/60 border border-sky-200">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BankLogo bankId={selectedBank.id} className="w-10 h-10 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-sky-950 truncate">
                        {selectedBank.fullName[language]}
                      </p>
                      <p className="text-[11px] text-slate-500">{selectedBank.shortName}</p>
                    </div>
                  </div>
                  {!bankConfirmed && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBankId('');
                        setBankConfirmed(false);
                      }}
                      className="text-[11px] font-semibold text-sky-700 hover:underline shrink-0"
                    >
                      เปลี่ยนธนาคาร
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    ชื่อบัญชี (กรอกได้เฉพาะตัวอักษรเท่านั้น ห้ามมีตัวเลข) *
                  </label>
                  <input
                    type="text"
                    disabled={bankConfirmed}
                    value={bankAccountName}
                    onChange={(e) => {
                      setBankAccountName(e.target.value);
                      setBankConfirmed(false);
                    }}
                    placeholder="เช่น SOMCHAI PHOMMAVONG MR"
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border-2 rounded-xl focus:outline-none ${
                      hasDigitsInBankName
                        ? 'border-rose-500 text-rose-900'
                        : 'border-sky-200 focus:border-sky-500'
                    }`}
                  />
                  {hasDigitsInBankName && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1">
                      ชื่อบัญชีห้ามมีตัวเลข กรอกได้เฉพาะตัวอักษรเท่านั้น
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    เลขบัญชี (กรอกได้เฉพาะตัวเลขเท่านั้น) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    disabled={bankConfirmed}
                    value={bankAccountNumber}
                    onChange={(e) => {
                      setBankAccountNumber(e.target.value);
                      setBankConfirmed(false);
                    }}
                    placeholder="เช่น 0191213197000"
                    className={`w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border-2 rounded-xl focus:outline-none ${
                      hasNonDigitsInBankNum
                        ? 'border-rose-500 text-rose-900'
                        : 'border-sky-200 focus:border-sky-500'
                    }`}
                  />
                  {hasNonDigitsInBankNum && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1">
                      เลขบัญชีต้องเป็นตัวเลขเท่านั้น (ห้ามมีตัวอักษรหรือสัญลักษณ์)
                    </p>
                  )}
                </div>

                {!bankConfirmed ? (
                  <button
                    type="button"
                    disabled={!isBankNameValid || !isBankNumValid}
                    onClick={() => setBankConfirmed(true)}
                    className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>ยืนยันบัญชีธนาคารนี้</span>
                  </button>
                ) : (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs font-bold text-emerald-800">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>ยืนยันข้อมูลบัญชีธนาคารเรียบร้อย</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setBankConfirmed(false)}
                      className="text-[11px] underline text-slate-600"
                    >
                      แก้ไขก่อนส่ง
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section 3: Personal Info + World Country Multilingual Search */}
          <div className="bg-white border border-sky-100 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-sky-950 flex items-center gap-2">
              <Globe className="w-4 h-4 text-sky-600" />
              <span>3. ข้อมูลส่วนตัวและสัญชาติ/ประเทศ</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  วันเดือนปีเกิด *
                </label>
                <input
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  เพศ *
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGender('male')}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                      gender === 'male'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                    }`}
                  >
                    เพศชาย
                  </button>
                  <button
                    type="button"
                    onClick={() => setGender('female')}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                      gender === 'female'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                    }`}
                  >
                    เพศหญิง
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  อายุ (ปี) *
                </label>
                <input
                  type="number"
                  min={12}
                  max={120}
                  required
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="เช่น 25"
                  className="w-full px-3 py-2.5 text-sm font-mono-tabular border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  บ้าน *
                </label>
                <input
                  type="text"
                  required
                  value={addressVillage}
                  onChange={(e) => setAddressVillage(e.target.value)}
                  placeholder="ชื่อบ้าน"
                  className="w-full px-3 py-2.5 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  เมือง *
                </label>
                <input
                  type="text"
                  required
                  value={addressDistrict}
                  onChange={(e) => setAddressDistrict(e.target.value)}
                  placeholder="ชื่อเมือง"
                  className="w-full px-3 py-2.5 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  แขวง *
                </label>
                <input
                  type="text"
                  required
                  value={addressProvince}
                  onChange={(e) => setAddressProvince(e.target.value)}
                  placeholder="ชื่อแขวง"
                  className="w-full px-3 py-2.5 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                ศาสนา *
              </label>
              <input
                type="text"
                required
                value={religion}
                onChange={(e) => setReligion(e.target.value)}
                placeholder="เช่น พุทธ, คริสต์, อิสลาม"
                className="w-full px-3.5 py-2.5 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Multilingual Country Search (Lao, Thai, English, Chinese) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-800">
                สัญชาติ / ประเทศ (ค้นหาได้ทั้งภาษาลาว ไทย อังกฤษ จีน — ต้องกดเลือกจากรายการ) *
              </label>

              {selectedCountry ? (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      {selectedCountry.th} · {selectedCountry.lo} · {selectedCountry.en} ({selectedCountry.zh})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCountry(null);
                      setCountryQuery('');
                    }}
                    className="text-xs font-semibold text-sky-700 hover:underline shrink-0"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={countryQuery}
                    onChange={(e) => setCountryQuery(e.target.value)}
                    placeholder="พิมพ์ชื่อประเทศ เช่น ลาว, ไทย, ລາວ, Laos, Thailand, 老挝, 中国..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6FBFE] border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
                  />
                  <div className="max-h-48 overflow-y-auto bg-white border border-sky-200 rounded-2xl divide-y divide-sky-50 shadow-xs">
                    {countryResults.length === 0 ? (
                      <p className="p-3 text-xs text-slate-500 text-center">
                        ไม่พบประเทศที่ตรงกับคำค้นหา กรุณาลองพิมพ์ใหม่อีกครั้ง
                      </p>
                    ) : (
                      countryResults.map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => {
                            setSelectedCountry(c);
                            setCountryQuery(c.th);
                          }}
                          className="w-full px-3.5 py-2.5 text-left text-xs hover:bg-sky-50 flex items-center justify-between gap-2 transition-colors"
                        >
                          <span className="font-bold text-slate-900">
                            {c.th} / {c.lo}
                          </span>
                          <span className="text-slate-500">
                            {c.en} · {c.zh}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs sm:text-sm font-bold text-rose-700 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-sky-600 via-cyan-500 to-teal-500 hover:from-sky-700 hover:to-teal-600 text-white text-sm sm:text-base font-extrabold shadow-md transition-all"
          >
            ส่งข้อมูลยืนยันตัวตน (KYC)
          </button>
        </form>
      )}
    </section>
  );
};
