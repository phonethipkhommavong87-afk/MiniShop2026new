import React, { useState, useEffect, useRef } from 'react';
import {
  LogIn,
  UserPlus,
  Smartphone,
  Lock,
  ArrowLeft,
  X,
  Camera,
  User,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  MessageCircle,
  MessageSquare,
  CheckCircle2,
  Send,
  KeyRound,
} from 'lucide-react';
import { AppLanguage, CustomerProfile } from '../types/shop';
import { STORE_LOGO_URL } from '../data/products';
import {
  checkPhoneExistsInFirebaseAuth,
  formatLaoPhoneE164,
  normalizePhoneForAuth,
  resetSmsRecaptcha,
  sendFirebaseSmsOtp,
  verifyFirebaseSmsOtp,
} from '../services/firebaseAuth';
import {
  checkPhoneAvailabilityOnServer,
  sendWhatsAppRegistrationOtp,
  verifyWhatsAppRegistrationOtp,
} from '../services/otpService';

interface AuthGateModalProps {
  open: boolean;
  initialMode?: 'choice' | 'login' | 'register';
  language?: AppLanguage;
  registeredCustomers: CustomerProfile[];
  onLoginSuccess: (customer: CustomerProfile) => void;
  onLoginWithCredentials?: (phone: string, password: string) => Promise<void>;
  onCompleteRegistration: (data: {
    fullName: string;
    phone: string;
    password: string;
    avatarUrl?: string;
  }) => void | Promise<void>;
  onGoogleCustomerSignIn?: () => Promise<void>;
  onOpenAdminLogin?: () => void;
  onClose: () => void;
}

const AUTH_COPY: Record<
  AppLanguage,
  {
    welcome: string;
    loginSubtitle: string;
    registerSubtitle: string;
    choiceHint: string;
    loginExisting: string;
    registerNew: string;
    back: string;
    phoneLabel: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    loginBtn: string;
    noAccount: string;
    registerLink: string;
    avatarTitle: string;
    changeAvatar: string;
    uploadAvatar: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    regPhoneLabel: string;
    setPasswordLabel: string;
    setPasswordPlaceholder: string;
    confirmPasswordLabel: string;
    confirmPasswordPlaceholder: string;
    finishRegisterBtn: string;
    errInvalidLogin: string;
    errNameOrPhone: string;
    errDuplicatePhone: string;
    errPasswordShort: string;
    errPasswordMismatch: string;
    googleSignInBtn: string;
    orDivider: string;
    syncHint: string;
    loadingText: string;
  }
> = {
  lo: {
    welcome: 'ຍິນດີຕ້ອນຮັບສູ່ຮ້ານຄ້າອອນລາຍ',
    loginSubtitle: 'ເຂົ້າສູ່ລະບົບດ້ວຍເບີໂທ ແລະ ລະຫັດຜ່ານ',
    registerSubtitle: 'ລົງທະບຽນສະມາຊິກໃໝ່',
    choiceHint:
      'ກະລຸນາເລືອກ ເຂົ້າສູ່ລະບົບ ສຳລັບລູກຄ້າເກົ່າ ຫຼື ລົງທະບຽນໃໝ່ — ຂໍ້ມູນທັງໝົດຈະຊິງຄ໌ຄົບທຸກເຄື່ອງອັດຕະໂນມັດ',
    loginExisting: 'ເຂົ້າສູ່ລະບົບ (ມີບັນຊີແລ້ວ)',
    registerNew: 'ລົງທະບຽນສະມາຊິກໃໝ່',
    back: 'ກັບຄືນ',
    phoneLabel: 'ເບີໂທລະສັບ *',
    passwordLabel: 'ລະຫັດຜ່ານ *',
    passwordPlaceholder: 'ປ້ອນລະຫັດຜ່ານທີ່ທ່ານຕັ້ງໄວ້',
    loginBtn: 'ເຂົ້າສູ່ລະບົບ',
    noAccount: 'ຍັງບໍ່ມີບັນຊີ?',
    registerLink: 'ລົງທະບຽນໃໝ່',
    avatarTitle: 'ຮູບໂປຣໄຟລ໌ຈະຕຸລັດ (ທາງເລືອກ)',
    changeAvatar: 'ປ່ຽນຮູບໂປຣໄຟລ໌',
    uploadAvatar: 'ອັບໂຫຼດຮູບໂປຣໄຟລ໌',
    fullNameLabel: 'ຊື່-ນາມສະກຸນ *',
    fullNamePlaceholder: 'ເຊັ່ນ ຄຳຫຼ້າ ວົງສະຫວັນ',
    regPhoneLabel: 'ເບີໂທລະສັບ *',
    setPasswordLabel: 'ຕັ້ງລະຫັດຜ່ານ *',
    setPasswordPlaceholder: 'ຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ',
    confirmPasswordLabel: 'ຢືນຢັນລະຫັດຜ່ານອີກຄັ້ງ *',
    confirmPasswordPlaceholder: 'ປ້ອນລະຫັດຜ່ານຄືນອີກຄັ້ງ',
    finishRegisterBtn: 'ຢືນຢັນການລົງທະບຽນ',
    errInvalidLogin:
      'ເບີໂທ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ ກະລຸນາກວດສອບ ຫຼື ລົງທະບຽນໃໝ່',
    errNameOrPhone:
      'ກະລຸນາປ້ອນຊື່ ແລະ ເບີໂທລະສັບໃຫ້ຖືກຕ້ອງ (ຢ່າງໜ້ອຍ 8 ຕົວເລກ)',
    errDuplicatePhone: 'ເບີໂທລະສັບນີ້ຖືກລົງທະບຽນແລ້ວ ກະລຸນາເຂົ້າສູ່ລະບົບ',
    errPasswordShort: 'ກະລຸນາຕັ້ງລະຫັດຜ່ານຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ',
    errPasswordMismatch: 'ລະຫັດຜ່ານທັງ 2 ຊ່ອງບໍ່ກົງກັນ',
    googleSignInBtn: 'ເຂົ້າສູ່ລະບົບດ້ວຍ Google (ຊິງຄ໌ຄລາວດ໌)',
    orDivider: 'ຫຼື',
    syncHint: 'ບັນຊີ ທີ່ຢູ່ ບັນຊີທະນາຄານ ກະຕ່າ ແລະ ອໍເດີ້ຈະຕິດຕາມໄປຄົບທຸກເຄື່ອງ',
    loadingText: 'ກຳລັງດຶງຂໍ້ມູນບັນຊີ...',
  },
  th: {
    welcome: 'ยินดีต้อนรับสู่ร้านค้าออนไลน์',
    loginSubtitle: 'เข้าสู่ระบบด้วยเบอร์โทรและรหัสผ่าน',
    registerSubtitle: 'สมัครสมาชิกใหม่',
    choiceHint:
      'เลือกเข้าสู่ระบบสำหรับลูกค้าเดิม หรือสมัครสมาชิกใหม่ — ข้อมูลบัญชีจะซิงก์ครบเหมือนกันทุกเครื่องอัตโนมัติ',
    loginExisting: 'เข้าสู่ระบบ (มีบัญชีแล้ว)',
    registerNew: 'สมัครสมาชิกใหม่',
    back: 'ย้อนกลับ',
    phoneLabel: 'เบอร์โทรศัพท์ *',
    passwordLabel: 'รหัสผ่าน *',
    passwordPlaceholder: 'กรอกรหัสผ่านที่คุณตั้งไว้',
    loginBtn: 'เข้าสู่ระบบ',
    noAccount: 'ยังไม่มีบัญชี?',
    registerLink: 'สมัครสมาชิกใหม่',
    avatarTitle: 'รูปโปรไฟล์สี่เหลี่ยม (ไม่บังคับ)',
    changeAvatar: 'เปลี่ยนรูปโปรไฟล์',
    uploadAvatar: 'อัปโหลดรูปโปรไฟล์',
    fullNameLabel: 'ชื่อ-นามสกุล *',
    fullNamePlaceholder: 'เช่น สมชาย ใจดี',
    regPhoneLabel: 'เบอร์โทรศัพท์ *',
    setPasswordLabel: 'ตั้งรหัสผ่าน *',
    setPasswordPlaceholder: 'อย่างน้อย 6 ตัวอักษร',
    confirmPasswordLabel: 'ยืนยันรหัสผ่านอีกครั้ง *',
    confirmPasswordPlaceholder: 'กรอกรหัสผ่านซ้ำอีกครั้ง',
    finishRegisterBtn: 'ยืนยันการสมัครสมาชิก',
    errInvalidLogin:
      'เบอร์โทรหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบหรือสมัครสมาชิกใหม่',
    errNameOrPhone:
      'กรุณากรอกชื่อและเบอร์โทรศัพท์ให้ครบถ้วน (อย่างน้อย 8 หลัก)',
    errDuplicatePhone: 'เบอร์โทรศัพท์นี้ลงทะเบียนแล้ว กรุณาเข้าสู่ระบบ',
    errPasswordShort: 'กรุณาตั้งรหัสผ่านอย่างน้อย 6 ตัวอักษร',
    errPasswordMismatch: 'รหัสผ่านทั้ง 2 ช่องไม่ตรงกัน',
    googleSignInBtn: 'เข้าสู่ระบบด้วย Google (ซิงก์คลาวด์ทุกเครื่อง)',
    orDivider: 'หรือ',
    syncHint: 'โปรไฟล์ ที่อยู่ บัญชีธนาคาร ตะกร้า และออเดอร์จะดึงมาครบทุกเครื่อง',
    loadingText: 'กำลังดึงข้อมูลบัญชี...',
  },
  en: {
    welcome: 'Welcome to Mini Shop Online',
    loginSubtitle: 'Sign in with phone & password',
    registerSubtitle: 'Register new account',
    choiceHint:
      'Sign in or register — your profile, addresses, bank account, cart, and orders stay 100% synced across devices.',
    loginExisting: 'Sign In (Existing Account)',
    registerNew: 'Register New Account',
    back: 'Back',
    phoneLabel: 'Phone Number *',
    passwordLabel: 'Password *',
    passwordPlaceholder: 'Enter your password',
    loginBtn: 'Sign In',
    noAccount: 'No account yet?',
    registerLink: 'Register',
    avatarTitle: 'Square Profile Photo (Optional)',
    changeAvatar: 'Change photo',
    uploadAvatar: 'Upload photo',
    fullNameLabel: 'Full Name *',
    fullNamePlaceholder: 'e.g. Alex Vongsavan',
    regPhoneLabel: 'Phone Number *',
    setPasswordLabel: 'Set Password *',
    setPasswordPlaceholder: 'At least 6 characters',
    confirmPasswordLabel: 'Confirm Password *',
    confirmPasswordPlaceholder: 'Re-enter your password',
    finishRegisterBtn: 'Complete Registration',
    errInvalidLogin:
      'Incorrect phone number or password. Please try again or register.',
    errNameOrPhone: 'Please enter your name and a valid phone number (at least 8 digits).',
    errDuplicatePhone: 'This phone number is already registered. Please sign in.',
    errPasswordShort: 'Password must be at least 6 characters.',
    errPasswordMismatch: 'Passwords do not match.',
    googleSignInBtn: 'Continue with Google (Cloud Sync)',
    orDivider: 'or',
    syncHint: 'All profile, addresses, bank, cart, and order data syncs across devices.',
    loadingText: 'Syncing account data...',
  },
  zh: {
    welcome: '欢迎来到 Mini Shop 在线商店',
    loginSubtitle: '使用手机号和密码登录',
    registerSubtitle: '注册新会员',
    choiceHint: '登录或注册后，您的资料、地址、银行账户、购物车和订单将在所有设备自动同步。',
    loginExisting: '登录（已有账号）',
    registerNew: '注册新账号',
    back: '返回',
    phoneLabel: '手机号码 *',
    passwordLabel: '密码 *',
    passwordPlaceholder: '请输入您的密码',
    loginBtn: '登录',
    noAccount: '还没有账号？',
    registerLink: '立即注册',
    avatarTitle: '方形头像（可选）',
    changeAvatar: '更换头像',
    uploadAvatar: '上传头像',
    fullNameLabel: '姓名 *',
    fullNamePlaceholder: '请输入您的姓名',
    regPhoneLabel: '手机号码 *',
    setPasswordLabel: '设置密码 *',
    setPasswordPlaceholder: '至少 6 个字符',
    confirmPasswordLabel: '再次确认密码 *',
    confirmPasswordPlaceholder: '请再次输入密码',
    finishRegisterBtn: '确认注册',
    errInvalidLogin: '手机号或密码不正确，请检查或重新注册',
    errNameOrPhone: '请输入姓名和有效的手机号码（至少 8 位数字）',
    errDuplicatePhone: '该手机号已注册，请直接登录',
    errPasswordShort: '密码至少需要 6 个字符',
    errPasswordMismatch: '两次输入的密码不一致',
    googleSignInBtn: '使用 Google 登录（云端同步）',
    orDivider: '或',
    syncHint: '账号、地址、银行卡、购物车与订单跨设备完整同步',
    loadingText: '正在同步账号数据...',
  },
};

function normalizePhone(raw: string): string {
  return raw
    .replace(/[๐-๙]/g, (ch) => String(ch.charCodeAt(0) - 0x0e50))
    .replace(/[໐-໙]/g, (ch) => String(ch.charCodeAt(0) - 0x0ed0))
    .replace(/[０-９]/g, (ch) => String(ch.charCodeAt(0) - 0xff10))
    .replace(/[\s\-().]/g, '')
    .trim();
}

export const AuthGateModal: React.FC<AuthGateModalProps> = ({
  open,
  initialMode = 'choice',
  language = 'lo',
  registeredCustomers,
  onLoginSuccess,
  onLoginWithCredentials,
  onCompleteRegistration,
  onGoogleCustomerSignIn,
  onOpenAdminLogin,
  onClose,
}) => {
  const c = AUTH_COPY[language] || AUTH_COPY.lo;
  const [mode, setMode] = useState<'choice' | 'login' | 'register'>(initialMode);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login State (Phone + Password)
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Registration State (Name + Laos +856 Phone + Mandatory OTP + Password + Confirm Password)
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const recaptchaContainerId = 'minishop-sms-otp-recaptcha';
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAvatarUrl, setRegAvatarUrl] = useState<string>('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  // New-Member OTP Verification State (Register ONLY — Login never asks for OTP)
  const [otpChannel, setOtpChannel] = useState<'sms' | 'whatsapp'>('sms');
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [otpSentToE164, setOtpSentToE164] = useState<string | null>(null);
  const [otpVerifiedE164, setOtpVerifiedE164] = useState<string | null>(null);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [otpInfoMsg, setOtpInfoMsg] = useState<string | null>(null);
  const [otpErrorMsg, setOtpErrorMsg] = useState<string | null>(null);

  const laoPhone = formatLaoPhoneE164(regPhone);
  const isOtpVerifiedForCurrentPhone = Boolean(
    laoPhone.isValid && otpVerifiedE164 && otpVerifiedE164 === laoPhone.e164
  );

  const otpCopy =
    language === 'th'
      ? {
          countryLabel: 'สปป.ลาว (+856)',
          phoneHint: 'กรอกเบอร์ลาว เช่น 020xxxxxxxx หรือ 20xxxxxxxx (ระบบตัดเลข 0 ตัวหน้าอัตโนมัติ)',
          formattedPreview: 'เบอร์ที่จะส่ง OTP:',
          invalidLaoPhone: 'กรุณากรอกเบอร์โทรศัพท์ สปป.ลาว ให้ถูกต้อง (เช่น 020xxxxxxxx หรือ 20xxxxxxxx)',
          channelLabel: 'เลือกช่องทางรับรหัส OTP (เฉพาะสมาชิกใหม่) *',
          smsBtn: 'รับ OTP ทาง SMS',
          smsSub: 'Firebase Phone Auth',
          waBtn: 'รับ OTP ทาง WhatsApp',
          waSub: 'WhatsApp Cloud API',
          sendOtpBtn: 'ส่งรหัส OTP',
          resendIn: (s: number) => `ส่งใหม่ได้ใน ${s} วินาที`,
          sendingOtp: 'กำลังส่ง OTP...',
          otpInputLabel: 'กรอกรหัส OTP 6 หลัก *',
          otpInputPlaceholder: 'กรอกตัวเลข 6 หลัก',
          verifyOtpBtn: 'ยืนยันรหัส OTP',
          verifyingOtp: 'กำลังตรวจสอบ...',
          otpSentSmsMsg: (e164: string) =>
            `ส่งรหัส OTP 6 หลักทาง SMS ไปยัง ${e164} แล้ว กรุณากรอกรหัสเพื่อยืนยัน`,
          otpSentWaMsg: (e164: string) =>
            `ส่งรหัส OTP 6 หลักทาง WhatsApp ไปยัง ${e164} แล้ว (หมดอายุใน 5 นาที)`,
          otpVerifiedTitle: 'ยืนยันเบอร์โทรศัพท์สำเร็จแล้ว',
          otpRequiredErr: 'กรุณายืนยันรหัส OTP 6 หลักให้สำเร็จก่อนกดยืนยันการสมัครสมาชิก',
          duplicatePhoneErr: 'เบอร์โทรศัพท์นี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบแทนการสมัครใหม่',
        }
      : language === 'en'
      ? {
          countryLabel: 'Laos (+856)',
          phoneHint: 'Enter Lao number e.g. 020xxxxxxxx or 20xxxxxxxx (leading 0 auto-removed)',
          formattedPreview: 'Formatted E.164:',
          invalidLaoPhone: 'Please enter a valid Laos (+856) phone number (e.g. 020xxxxxxxx or 20xxxxxxxx).',
          channelLabel: 'Select OTP Verification Channel (New Members Only) *',
          smsBtn: 'Receive OTP via SMS',
          smsSub: 'Firebase Phone Auth',
          waBtn: 'Receive OTP via WhatsApp',
          waSub: 'WhatsApp Cloud API',
          sendOtpBtn: 'Send OTP Code',
          resendIn: (s: number) => `Resend in ${s}s`,
          sendingOtp: 'Sending OTP...',
          otpInputLabel: 'Enter 6-Digit OTP Code *',
          otpInputPlaceholder: '6 digits',
          verifyOtpBtn: 'Verify OTP',
          verifyingOtp: 'Verifying...',
          otpSentSmsMsg: (e164: string) =>
            `6-digit SMS OTP sent to ${e164}. Please enter the code below.`,
          otpSentWaMsg: (e164: string) =>
            `6-digit WhatsApp OTP sent to ${e164} (valid for 5 minutes).`,
          otpVerifiedTitle: 'Phone number verified',
          otpRequiredErr: 'Please complete 6-digit OTP verification before registering.',
          duplicatePhoneErr: 'This phone number is already in use. Please sign in instead.',
        }
      : language === 'zh'
      ? {
          countryLabel: '老挝 (+856)',
          phoneHint: '输入老挝号码如 020xxxxxxxx 或 20xxxxxxxx（自动去除首位 0）',
          formattedPreview: '国际格式号码：',
          invalidLaoPhone: '请输入有效的老挝 (+856) 手机号（如 020xxxxxxxx）',
          channelLabel: '选择验证码接收方式（仅新会员注册需要）*',
          smsBtn: '通过 SMS 短信接收 OTP',
          smsSub: 'Firebase Phone Auth',
          waBtn: '通过 WhatsApp 接收 OTP',
          waSub: 'WhatsApp Cloud API',
          sendOtpBtn: '发送 OTP 验证码',
          resendIn: (s: number) => `${s} 秒后可重发`,
          sendingOtp: '正在发送...',
          otpInputLabel: '输入 6 位 OTP 验证码 *',
          otpInputPlaceholder: '输入 6 位数字',
          verifyOtpBtn: '验证 OTP',
          verifyingOtp: '验证中...',
          otpSentSmsMsg: (e164: string) =>
            `已向 ${e164} 发送 6 位短信验证码，请输入验证。`,
          otpSentWaMsg: (e164: string) =>
            `已通过 WhatsApp 向 ${e164} 发送 6 位验证码（5 分钟内有效）。`,
          otpVerifiedTitle: '手机号验证成功',
          otpRequiredErr: '请先完成 6 位 OTP 验证码校验后再提交注册。',
          duplicatePhoneErr: '该手机号已被注册使用，请直接登录。',
        }
      : {
          countryLabel: 'ສປປ.ລາວ (+856)',
          phoneHint: 'ປ້ອນເບີລາວ ເຊັ່ນ 020xxxxxxxx ຫຼື 20xxxxxxxx (ລະບົບຕັດເລກ 0 ທາງໜ້າອັດຕະໂນມັດ)',
          formattedPreview: 'ເບີທີ່ຈະສົ່ງ OTP:',
          invalidLaoPhone: 'ກະລຸນາປ້ອນເບີໂທລະສັບ ສປປ.ລາວ ໃຫ້ຖືກຕ້ອງ (ເຊັ່ນ 020xxxxxxxx ຫຼື 20xxxxxxxx)',
          channelLabel: 'ເລືອກຊ່ອງທາງຮັບລະຫັດ OTP (ສະເພາະສະມາຊິກໃໝ່) *',
          smsBtn: 'ຮັບ OTP ທາງ SMS',
          smsSub: 'Firebase Phone Auth',
          waBtn: 'ຮັບ OTP ທາງ WhatsApp',
          waSub: 'WhatsApp Cloud API',
          sendOtpBtn: 'ສົ່ງລະຫັດ OTP',
          resendIn: (s: number) => `ສົ່ງໃໝ່ໄດ້ໃນ ${s} ວິນາທີ`,
          sendingOtp: 'ກຳລັງສົ່ງ OTP...',
          otpInputLabel: 'ປ້ອນລະຫັດ OTP 6 ຫຼັກ *',
          otpInputPlaceholder: 'ປ້ອນຕົວເລກ 6 ຫຼັກ',
          verifyOtpBtn: 'ຢືນຢັນລະຫັດ OTP',
          verifyingOtp: 'ກຳລັງກວດສອບ...',
          otpSentSmsMsg: (e164: string) =>
            `ສົ່ງລະຫັດ OTP 6 ຫຼັກທາງ SMS ໄປຍັງ ${e164} ແລ້ວ ກະລຸນາປ້ອນລະຫັດເພື່ອຢືນຢັນ`,
          otpSentWaMsg: (e164: string) =>
            `ສົ່ງລະຫັດ OTP 6 ຫຼັກທາງ WhatsApp ໄປຍັງ ${e164} ແລ້ວ (ໝົດອາຍຸໃນ 5 ນາທີ)`,
          otpVerifiedTitle: 'ຢືນຢັນເບີໂທລະສັບສຳເລັດແລ້ວ',
          otpRequiredErr: 'ກະລຸນາຢືນຢັນລະຫັດ OTP 6 ຫຼັກໃຫ້ສຳເລັດກ່ອນກົດຢືນຢັນການລົງທະບຽນ',
          duplicatePhoneErr: 'ເບີໂທລະສັບນີ້ຖືກໃຊ້ງານແລ້ວ ກະລຸນາເຂົ້າສູ່ລະບົບແທນການລົງທະບຽນໃໝ່',
        };

  // 60-second OTP resend countdown timer
  useEffect(() => {
    if (otpCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCountdown]);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setLoginPhone('');
      setLoginPassword('');
      setShowLoginPassword(false);
      setShowRegPassword(false);
      setShowRegConfirmPassword(false);
      setLoginError(null);
      setRegError(null);
      setIsSubmitting(false);
      setOtpCodeInput('');
      setOtpSentToE164(null);
      setOtpVerifiedE164(null);
      setOtpInfoMsg(null);
      setOtpErrorMsg(null);
      setOtpSending(false);
      setOtpVerifying(false);
      setOtpCountdown(0);
    } else {
      resetSmsRecaptcha();
    }
  }, [open, initialMode]);

  useEffect(() => {
    return () => {
      resetSmsRecaptcha();
    };
  }, []);

  if (!open) return null;

  const handleGoogleClick = async () => {
    if (!onGoogleCustomerSignIn || isSubmitting) return;
    setLoginError(null);
    setRegError(null);
    setIsSubmitting(true);
    try {
      await onGoogleCustomerSignIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : c.errInvalidLogin;
      setLoginError(msg);
      setRegError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendRegistrationOtp = async () => {
    if (otpSending || otpCountdown > 0) return;
    setOtpErrorMsg(null);
    setOtpInfoMsg(null);
    setRegError(null);

    if (!laoPhone.isValid) {
      setOtpErrorMsg(otpCopy.invalidLaoPhone);
      return;
    }

    setOtpSending(true);
    try {
      // 1. Check duplicate phone across loaded customers, Firebase Auth, and backend DB BEFORE sending OTP
      const targetCanonical = normalizePhoneForAuth(laoPhone.canonicalLocal);
      const duplicateInLoaded = registeredCustomers.some(
        (cust) => normalizePhoneForAuth(cust.phone) === targetCanonical
      );
      if (duplicateInLoaded) {
        setOtpErrorMsg(otpCopy.duplicatePhoneErr);
        return;
      }

      const [existsInFirebase, serverCheck] = await Promise.all([
        checkPhoneExistsInFirebaseAuth(laoPhone.canonicalLocal),
        checkPhoneAvailabilityOnServer(laoPhone.e164).catch(() => ({
          exists: false,
          e164Phone: laoPhone.e164,
          canonicalPhone: laoPhone.canonicalLocal,
        })),
      ]);

      if (existsInFirebase || serverCheck.exists) {
        setOtpErrorMsg(otpCopy.duplicatePhoneErr);
        return;
      }

      // 2. Dispatch OTP via selected channel (SMS via Firebase Phone Auth or WhatsApp via Meta Cloud API)
      if (otpChannel === 'sms') {
        const res = await sendFirebaseSmsOtp(
          laoPhone.e164,
          recaptchaContainerId,
          language
        );
        setOtpSentToE164(res.e164Phone);
        setOtpVerifiedE164(null);
        setOtpCodeInput('');
        setOtpCountdown(60);
        setOtpInfoMsg(otpCopy.otpSentSmsMsg(res.e164Phone));
      } else {
        const res = await sendWhatsAppRegistrationOtp(laoPhone.e164, language);
        setOtpSentToE164(res.e164Phone || laoPhone.e164);
        setOtpVerifiedE164(null);
        setOtpCodeInput('');
        setOtpCountdown(res.cooldownSeconds || 60);
        setOtpInfoMsg(otpCopy.otpSentWaMsg(res.e164Phone || laoPhone.e164));
      }
    } catch (err) {
      setOtpErrorMsg(
        err instanceof Error ? err.message : otpCopy.invalidLaoPhone
      );
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyRegistrationOtp = async () => {
    if (otpVerifying || !otpSentToE164) return;
    const cleanCode = otpCodeInput.replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setOtpErrorMsg(otpCopy.otpInputPlaceholder);
      return;
    }

    setOtpErrorMsg(null);
    setOtpVerifying(true);
    try {
      if (otpChannel === 'sms') {
        const res = await verifyFirebaseSmsOtp(cleanCode, otpSentToE164, language);
        setOtpVerifiedE164(res.e164Phone);
      } else {
        const res = await verifyWhatsAppRegistrationOtp(
          otpSentToE164,
          cleanCode,
          language
        );
        setOtpVerifiedE164(res.e164Phone || otpSentToE164);
      }
      setOtpInfoMsg(null);
      setOtpErrorMsg(null);
    } catch (err) {
      setOtpErrorMsg(err instanceof Error ? err.message : otpCopy.otpRequiredErr);
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleFinishRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setRegError(null);

    if (!regName.trim() || !laoPhone.isValid) {
      setRegError(!regName.trim() ? c.errNameOrPhone : otpCopy.invalidLaoPhone);
      return;
    }

    // Mandatory OTP verification guard for new registrations ONLY
    if (!isOtpVerifiedForCurrentPhone) {
      setRegError(otpCopy.otpRequiredErr);
      return;
    }

    const cleanPass = regPassword.trim();
    const cleanConfirm = regConfirmPassword.trim();
    if (cleanPass.length < 6) {
      setRegError(c.errPasswordShort);
      return;
    }
    if (cleanPass !== cleanConfirm) {
      setRegError(c.errPasswordMismatch);
      return;
    }

    setIsSubmitting(true);
    try {
      await onCompleteRegistration({
        fullName: regName.trim(),
        phone: laoPhone.canonicalLocal,
        password: cleanPass,
        avatarUrl: regAvatarUrl || undefined,
      });

      setRegName('');
      setRegPhone('');
      setRegAvatarUrl('');
      setRegPassword('');
      setRegConfirmPassword('');
      setOtpCodeInput('');
      setOtpSentToE164(null);
      setOtpVerifiedE164(null);
      setOtpCountdown(0);
      resetSmsRecaptcha();
    } catch (err) {
      setRegError(err instanceof Error ? err.message : c.errDuplicatePhone);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const minSide = Math.min(img.width, img.height);
        const sx = Math.floor((img.width - minSide) / 2);
        const sy = Math.floor((img.height - minSide) / 2);
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 600;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 600, 600);
          setRegAvatarUrl(canvas.toDataURL('image/jpeg', 0.88));
        }
      };
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setLoginError(null);
    const cleanPhone = normalizePhone(loginPhone);

    if (!onLoginWithCredentials) {
      setLoginError(c.errInvalidLogin);
      return;
    }
    setIsSubmitting(true);
    try {
      await onLoginWithCredentials(cleanPhone, loginPassword);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : c.errInvalidLogin);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C4A6E]/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mini Shop Auth"
    >
      <div className="w-full max-w-md bg-white border border-sky-200 rounded-3xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="px-6 py-5 bg-gradient-to-br from-[#EAF6FD] to-white border-b border-sky-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <img
              src={STORE_LOGO_URL}
              alt="Mini Shop"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border border-sky-200"
            />
            <div>
              <h2 className="font-display text-lg font-bold text-sky-950">
                Mini Shop
              </h2>
              <p className="text-xs text-sky-700">
                {mode === 'choice'
                  ? c.welcome
                  : mode === 'login'
                  ? c.loginSubtitle
                  : c.registerSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-sky-50 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {mode === 'choice' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600 text-center leading-relaxed">
                {c.choiceHint}
              </p>

              <div className="grid grid-cols-1 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-xs transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{c.loginExisting}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setRegError(null);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors"
                >
                  <UserPlus className="w-4 h-4 text-sky-600" />
                  <span>{c.registerNew}</span>
                </button>

                {onOpenAdminLogin && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdminLogin();
                    }}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold text-white bg-sky-950 hover:bg-sky-900 rounded-xl transition-colors shadow-xs"
                  >
                    <ShieldCheck className="w-4 h-4 text-sky-300" />
                    <span>
                      {language === 'th'
                        ? 'เข้าสู่ระบบแอดมิน (Admin Login)'
                        : language === 'en'
                          ? 'Admin Login'
                          : language === 'zh'
                            ? '管理员登录 (Admin Login)'
                            : 'ເຂົ້າສູ່ລະບົບແອັດມິນ (Admin Login)'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <button
                type="button"
                onClick={() => setMode('choice')}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 mb-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{c.back}</span>
              </button>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {c.phoneLabel}
                </label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    placeholder="020xxxxxxxx"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {c.passwordLabel}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder={c.passwordPlaceholder}
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-sky-700"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {loginError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                <span>{isSubmitting ? c.loadingText : c.loginBtn}</span>
              </button>

              <p className="text-xs text-center text-slate-500 pt-1">
                {c.noAccount}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setRegError(null);
                  }}
                  className="text-sky-700 font-semibold hover:underline"
                >
                  {c.registerLink}
                </button>
              </p>

              {onOpenAdminLogin && (
                <div className="pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdminLogin();
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-sky-950 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-sky-700" />
                    <span>
                      {language === 'th'
                        ? 'เข้าสู่ระบบแอดมิน (Admin Login)'
                        : language === 'en'
                          ? 'Switch to Admin Login'
                          : language === 'zh'
                            ? '切换到管理员登录'
                            : 'ເຂົ້າສູ່ລະບົບແອັດມິນ (Admin Login)'}
                    </span>
                  </button>
                </div>
              )}
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleFinishRegister} className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setRegError(null);
                  setMode('choice');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{c.back}</span>
              </button>

              {/* Optional Square Profile Photo Upload */}
              <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#F6FBFE] border border-sky-100">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleRegAvatarChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="w-16 h-16 aspect-square rounded-2xl overflow-hidden bg-white border-2 border-dashed border-sky-300 hover:border-sky-500 flex items-center justify-center text-sky-600 shrink-0 transition-colors"
                >
                  {regAvatarUrl ? (
                    <img
                      src={regAvatarUrl}
                      alt="Avatar preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-6 h-6" />
                  )}
                </button>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold text-slate-900">
                    {c.avatarTitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-sky-800 bg-sky-100/70 hover:bg-sky-100 rounded-lg transition-colors"
                  >
                    <Camera className="w-3 h-3" />
                    <span>{regAvatarUrl ? c.changeAvatar : c.uploadAvatar}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {c.fullNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder={c.fullNamePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Laos (+856) Phone Number Input + Auto Leading-Zero Strip */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-700">
                  {c.regPhoneLabel} ·{' '}
                  <span className="text-sky-700 font-semibold">{otpCopy.countryLabel}</span>
                </label>
                <div className="flex items-stretch rounded-xl border border-sky-200 bg-white overflow-hidden focus-within:border-sky-500">
                  <div className="px-3 py-2.5 bg-sky-50 border-r border-sky-200 flex items-center gap-1.5 text-xs font-bold text-sky-900 shrink-0 select-none">
                    <span aria-hidden="true">🇱🇦</span>
                    <span className="font-mono-tabular">+856</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    value={regPhone}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      setRegPhone(nextVal);
                      const nextParsed = formatLaoPhoneE164(nextVal);
                      if (otpVerifiedE164 && nextParsed.e164 !== otpVerifiedE164) {
                        setOtpVerifiedE164(null);
                      }
                      if (otpSentToE164 && nextParsed.e164 !== otpSentToE164) {
                        setOtpSentToE164(null);
                        setOtpCodeInput('');
                        setOtpInfoMsg(null);
                      }
                      setOtpErrorMsg(null);
                    }}
                    placeholder="020xxxxxxxx / 20xxxxxxxx"
                    className="flex-1 min-w-0 px-3 py-2.5 text-sm font-mono-tabular bg-white focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                  <span className="text-slate-500">{otpCopy.phoneHint}</span>
                  {laoPhone.subscriber && (
                    <span
                      className={`font-mono-tabular font-bold px-2 py-0.5 rounded-md ${
                        laoPhone.isValid
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {otpCopy.formattedPreview} {laoPhone.e164}
                    </span>
                  )}
                </div>
              </div>

              {/* Mandatory New-Member OTP Verification Box (SMS or WhatsApp) */}
              <div className="p-3.5 rounded-2xl bg-[#F4FAFE] border border-sky-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-sky-950 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>{otpCopy.channelLabel}</span>
                  </p>
                </div>

                {/* Channel Selector: SMS vs WhatsApp */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isOtpVerifiedForCurrentPhone}
                    onClick={() => {
                      setOtpChannel('sms');
                      setOtpErrorMsg(null);
                      setOtpInfoMsg(null);
                      setOtpSentToE164(null);
                      setOtpCodeInput('');
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-60 ${
                      otpChannel === 'sms'
                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{otpCopy.smsBtn}</span>
                    </div>
                    <p
                      className={`text-[10px] mt-0.5 ${
                        otpChannel === 'sms' ? 'text-sky-100' : 'text-slate-400'
                      }`}
                    >
                      {otpCopy.smsSub}
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={isOtpVerifiedForCurrentPhone}
                    onClick={() => {
                      setOtpChannel('whatsapp');
                      setOtpErrorMsg(null);
                      setOtpInfoMsg(null);
                      setOtpSentToE164(null);
                      setOtpCodeInput('');
                      resetSmsRecaptcha();
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-60 ${
                      otpChannel === 'whatsapp'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-700 border-sky-200 hover:bg-emerald-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{otpCopy.waBtn}</span>
                    </div>
                    <p
                      className={`text-[10px] mt-0.5 ${
                        otpChannel === 'whatsapp' ? 'text-emerald-100' : 'text-slate-400'
                      }`}
                    >
                      {otpCopy.waSub}
                    </p>
                  </button>
                </div>

                {/* Verified State vs Send + Enter 6-Digit OTP */}
                {isOtpVerifiedForCurrentPhone ? (
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      {otpCopy.otpVerifiedTitle} ({otpVerifiedE164})
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      disabled={otpSending || otpCountdown > 0 || !laoPhone.isValid}
                      onClick={handleSendRegistrationOtp}
                      className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-55 ${
                        otpChannel === 'whatsapp'
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-sky-600 hover:bg-sky-700'
                      }`}
                    >
                      {otpSending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {otpSending
                          ? otpCopy.sendingOtp
                          : otpCountdown > 0
                          ? otpCopy.resendIn(otpCountdown)
                          : otpCopy.sendOtpBtn}
                      </span>
                    </button>

                    {otpInfoMsg && (
                      <p className="text-[11px] font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-xl px-3 py-2">
                        {otpInfoMsg}
                      </p>
                    )}

                    {/* 6-Digit OTP Input & Verify Button */}
                    {otpSentToE164 && otpSentToE164 === laoPhone.e164 && (
                      <div className="space-y-1.5 pt-1">
                        <label className="block text-[11px] font-bold text-slate-700">
                          {otpCopy.otpInputLabel}
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            value={otpCodeInput}
                            onChange={(e) => {
                              setOtpCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                              setOtpErrorMsg(null);
                            }}
                            placeholder={otpCopy.otpInputPlaceholder}
                            className="flex-1 min-w-0 px-3 py-2 text-center text-base font-mono-tabular font-extrabold tracking-[0.35em] bg-white border border-sky-300 rounded-xl focus:outline-none focus:border-sky-600"
                          />
                          <button
                            type="button"
                            disabled={otpVerifying || otpCodeInput.length !== 6}
                            onClick={handleVerifyRegistrationOtp}
                            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                          >
                            {otpVerifying ? otpCopy.verifyingOtp : otpCopy.verifyOtpBtn}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {otpErrorMsg && (
                  <p className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {otpErrorMsg}
                  </p>
                )}

                {/* Invisible reCAPTCHA mount for Firebase Phone Auth */}
                <div id={recaptchaContainerId} className="hidden" />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {c.setPasswordLabel}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder={c.setPasswordPlaceholder}
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-sky-700"
                  >
                    {showRegPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {c.confirmPasswordLabel}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showRegConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder={c.confirmPasswordPlaceholder}
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegConfirmPassword((prev) => !prev)}
                    aria-label={
                      showRegConfirmPassword ? 'Hide password' : 'Show password'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-sky-700"
                  >
                    {showRegConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {regError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  {regError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !isOtpVerifiedForCurrentPhone}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isSubmitting ? c.loadingText : c.finishRegisterBtn}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
