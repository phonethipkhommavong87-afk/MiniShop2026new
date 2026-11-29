import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithPhoneNumber,
  fetchSignInMethodsForEmail,
  RecaptchaVerifier,
  ConfirmationResult,
  updateProfile,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { firebaseConfig } from './firebaseConfig';
import { AppLanguage } from '../types/shop';

export const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/gmail.send',
];

export const PHONE_AUTH_EMAIL_DOMAIN = 'member.minishop.app';
export const PRIMARY_ADMIN_PHONE = '02097315462';
export const PRIMARY_ADMIN_MEMBER_ID = 'Admin-2005';
export const PRIMARY_ADMIN_AUTH_EMAIL = `p.${PRIMARY_ADMIN_PHONE}@${PHONE_AUTH_EMAIL_DOMAIN}`;

export const firebaseApp =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);

// Workspace OAuth provider (Sheets + Gmail scopes for Admin Workspace integration)
const workspaceProvider = new GoogleAuthProvider();
SCOPES.forEach((scope) => workspaceProvider.addScope(scope));
workspaceProvider.setCustomParameters({
  prompt: 'consent',
});

// Lightweight Customer/Account Google Sign-In provider for cross-device Firebase Firestore sync
const customerGoogleProvider = new GoogleAuthProvider();
customerGoogleProvider.setCustomParameters({
  prompt: 'select_account',
});

let isSigningIn = false;
// Strictly cache OAuth access token in memory only (never localStorage or sessionStorage)
let cachedAccessToken: string | null = null;

/**
 * Canonicalize Lao/Thai/international phone numbers so the exact same phone number
 * always maps to the exact same Firebase Authentication account across all devices.
 */
export function normalizePhoneForAuth(raw: string): string {
  const digits = raw
    .replace(/[๐-๙]/g, (ch) => String(ch.charCodeAt(0) - 0x0e50))
    .replace(/[໐-໙]/g, (ch) => String(ch.charCodeAt(0) - 0x0ed0))
    .replace(/[０-９]/g, (ch) => String(ch.charCodeAt(0) - 0xff10))
    .replace(/\D/g, '');
  if (!digits) return '';
  if (/^008560?[23]0\d{7,8}$/.test(digits)) {
    return digits.replace(/^008560?/, '0');
  }
  if (/^8560?[23]0\d{7,8}$/.test(digits)) {
    return digits.replace(/^8560?/, '0');
  }
  if (/^20\d{8}$/.test(digits)) return `0${digits}`;
  if (/^30\d{7}$/.test(digits)) return `0${digits}`;
  return digits;
}

export interface LaoPhoneNormalized {
  isValid: boolean;
  e164: string; // e.g. +8562097315462
  whatsappDigits: string; // e.g. 8562097315462
  canonicalLocal: string; // e.g. 02097315462 (matches existing accounts 100%)
  subscriber: string; // e.g. 2097315462 (leading 0 stripped)
}

/**
 * Formats Lao PDR (+856) phone numbers for registration OTP:
 * Automatically strips leading 0 (e.g. 020xxxxxxxx -> +85620xxxxxxxx, 20xxxxxxxx -> +85620xxxxxxxx).
 */
export function formatLaoPhoneE164(raw: string): LaoPhoneNormalized {
  const digits = raw
    .replace(/[๐-๙]/g, (ch) => String(ch.charCodeAt(0) - 0x0e50))
    .replace(/[໐-໙]/g, (ch) => String(ch.charCodeAt(0) - 0x0ed0))
    .replace(/[０-９]/g, (ch) => String(ch.charCodeAt(0) - 0xff10))
    .replace(/\D/g, '');

  let subscriber = digits;
  if (subscriber.startsWith('00856')) {
    subscriber = subscriber.slice(5);
  } else if (subscriber.startsWith('856')) {
    subscriber = subscriber.slice(3);
  }
  // Automatically strip leading zeros (e.g., 020xxxxxxxx -> 20xxxxxxxx)
  subscriber = subscriber.replace(/^0+/, '');

  // Lao mobile: 20 + 8 digits (10 digits), Lao fixed/ETL: 30 + 7 digits (9 digits)
  const isValid = /^(20\d{8}|30\d{7})$/.test(subscriber);
  const e164 = subscriber ? `+856${subscriber}` : '';
  const whatsappDigits = subscriber ? `856${subscriber}` : '';
  const canonicalLocal = subscriber ? `0${subscriber}` : '';

  return {
    isValid,
    e164,
    whatsappDigits,
    canonicalLocal,
    subscriber,
  };
}

/**
 * Deterministically maps a normalized phone number to a synthetic Firebase Auth email
 * used strictly with Firebase Email/Password authentication.
 */
export function phoneToAuthEmail(rawPhone: string): string {
  const canonical = normalizePhoneForAuth(rawPhone);
  const digits = canonical.replace(/\D/g, '');
  return `p.${digits}@${PHONE_AUTH_EMAIL_DOMAIN}`;
}

export function isPhoneAuthEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return /^p\.[0-9]{8,15}@member\.minishop\.app$/i.test(email.trim());
}

export function extractPhoneFromAuthEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const match = email.trim().match(/^p\.([0-9]{8,15})@member\.minishop\.app$/i);
  return match ? match[1] : null;
}

export function isAdminPhoneNumber(rawPhone: string | null | undefined): boolean {
  if (!rawPhone) return false;
  return normalizePhoneForAuth(rawPhone) === PRIMARY_ADMIN_PHONE;
}

export function isPhoneAdminUser(user: User | null | undefined): boolean {
  if (!user?.email) return false;
  return user.email.trim().toLowerCase() === PRIMARY_ADMIN_AUTH_EMAIL;
}

/**
 * Generates a 6-8 digit numeric Member ID (strictly once on first-time customer registration).
 */
export function generateRandomNumericMemberId(): string {
  const min = 1000000; // 7 digits (strictly within 6-8 digits)
  const max = 9999999;
  const range = max - min + 1;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return String(min + (buf[0] % range));
  }
  return String(min + Math.floor(Math.random() * range));
}

/**
 * True when the Firebase user is authorized to read/write their own customer Firestore documents:
 * either a verified Google/email user OR a phone+password member authenticated via Firebase Auth.
 */
export function isEligibleFirebaseCustomer(user: User | null | undefined): boolean {
  if (!user) return false;
  return Boolean(user.emailVerified || isPhoneAuthEmail(user.email));
}

function formatPhoneAuthError(err: unknown, language: AppLanguage = 'lo'): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  if (code === 'auth/email-already-in-use') {
    if (language === 'th') {
      return new Error('เบอร์โทรศัพท์นี้ถูกลงทะเบียนแล้ว กรุณาเข้าสู่ระบบ');
    }
    if (language === 'en') {
      return new Error('This phone number is already registered. Please sign in.');
    }
    if (language === 'zh') {
      return new Error('该手机号码已注册，请直接登录');
    }
    return new Error('ເບີໂທລະສັບນີ້ຖືກລົງທະບຽນແລ້ວ ກະລຸນາເຂົ້າສູ່ລະບົບ');
  }

  if (code === 'auth/weak-password') {
    if (language === 'th') {
      return new Error('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
    }
    if (language === 'en') {
      return new Error('Password must be at least 6 characters long.');
    }
    if (language === 'zh') {
      return new Error('密码长度至少需要 6 个字符');
    }
    return new Error('ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ');
  }

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-login-credentials'
  ) {
    if (language === 'th') {
      return new Error('เบอร์โทรศัพท์หรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบหรือสมัครสมาชิกใหม่');
    }
    if (language === 'en') {
      return new Error('Incorrect phone number or password. Please check or register.');
    }
    if (language === 'zh') {
      return new Error('手机号或密码不正确，请核对或注册新账号');
    }
    return new Error('ເບີໂທ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ ກະລຸນາກວດສອບ ຫຼື ລົງທະບຽນໃໝ່');
  }

  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/configuration-not-found'
  ) {
    if (language === 'th') {
      return new Error(
        'ยังไม่ได้เปิดใช้งาน Email/Password ใน Firebase Console — กรุณาไปที่ Authentication > Sign-in method > เปิดใช้งาน Email/Password แล้วลองใหม่อีกครั้ง'
      );
    }
    if (language === 'en') {
      return new Error(
        'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method → Email/Password and try again.'
      );
    }
    if (language === 'zh') {
      return new Error(
        '尚未在 Firebase 控制台启用 Email/Password 登录方式，请前往 Authentication → Sign-in method 开启后重试'
      );
    }
    return new Error(
      'ຍັງບໍ່ໄດ້ເປີດໃຊ້ງານ Email/Password ໃນ Firebase Console — ກະລຸນາໄປທີ່ Authentication > Sign-in method > ເປີດໃຊ້ງານ Email/Password ແລ້ວລອງໃໝ່'
    );
  }

  if (code === 'auth/too-many-requests') {
    if (language === 'th') {
      return new Error('ลองเข้าสู่ระบบผิดหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่');
    }
    if (language === 'en') {
      return new Error('Too many failed attempts. Please wait a moment and try again.');
    }
    if (language === 'zh') {
      return new Error('尝试次数过多，请稍后再试');
    }
    return new Error('ລອງເຂົ້າສູ່ລະບົບຫຼາຍຄັ້ງເກີນໄປ ກະລຸນາລໍຖ້າສັກຄູ່ແລ້ວລອງໃໝ່');
  }

  if (code === 'auth/network-request-failed') {
    if (language === 'th') {
      return new Error('ไม่สามารถเชื่อมต่อฐานข้อมูล Firebase ได้ กรุณาตรวจสอบอินเทอร์เน็ต');
    }
    if (language === 'en') {
      return new Error('Network error connecting to Firebase. Please check your connection.');
    }
    if (language === 'zh') {
      return new Error('网络连接失败，无法连接到 Firebase，请检查网络');
    }
    return new Error('ບໍ່ສາມາດເຊື່ອມຕໍ່ຖານຂໍ້ມູນ Firebase ໄດ້ ກະລຸນາກວດສອບອິນເຕີເນັດ');
  }

  if (err instanceof Error && err.message) return err;
  return new Error(
    language === 'th'
      ? 'ไม่สามารถดำเนินการกับ Firebase Authentication ได้ กรุณาลองใหม่อีกครั้ง'
      : 'ບໍ່ສາມາດດຳເນີນການກັບ Firebase Authentication ໄດ້ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ'
  );
}

/**
 * Registers a new member directly in Firebase Authentication using their normalized phone number
 * and password so they can sign in from any device and load their Firestore cloud data.
 */
export const registerWithPhoneAndPassword = async (params: {
  fullName: string;
  phone: string;
  password: string;
  language?: AppLanguage;
}): Promise<{ user: User; canonicalPhone: string }> => {
  const canonicalPhone = normalizePhoneForAuth(params.phone);
  const digits = canonicalPhone.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) {
    throw new Error(
      params.language === 'th'
        ? 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (8-15 หลัก)'
        : 'ກະລຸນາປ້ອນເບີໂທລະສັບໃຫ້ຖືກຕ້ອງ (8-15 ຕົວເລກ)'
    );
  }
  const cleanPassword = params.password.trim();
  if (cleanPassword.length < 6) {
    throw formatPhoneAuthError({ code: 'auth/weak-password' }, params.language);
  }

  const syntheticEmail = phoneToAuthEmail(canonicalPhone);
  try {
    isSigningIn = true;
    const credential = await createUserWithEmailAndPassword(
      auth,
      syntheticEmail,
      cleanPassword
    );
    const cleanName = params.fullName.trim().slice(0, 120);
    if (cleanName) {
      await updateProfile(credential.user, { displayName: cleanName }).catch(() => {});
    }
    return { user: credential.user, canonicalPhone };
  } catch (err) {
    throw formatPhoneAuthError(err, params.language);
  } finally {
    isSigningIn = false;
  }
};

/**
 * Signs in an existing member directly against Firebase Authentication using their phone number
 * and password from any device.
 */
export const loginWithPhoneAndPassword = async (params: {
  phone: string;
  password: string;
  language?: AppLanguage;
}): Promise<{ user: User; canonicalPhone: string }> => {
  const canonicalPhone = normalizePhoneForAuth(params.phone);
  const digits = canonicalPhone.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) {
    throw formatPhoneAuthError({ code: 'auth/invalid-credential' }, params.language);
  }
  const cleanPassword = params.password.trim();
  if (!cleanPassword) {
    throw formatPhoneAuthError({ code: 'auth/invalid-credential' }, params.language);
  }

  const syntheticEmail = phoneToAuthEmail(canonicalPhone);
  try {
    isSigningIn = true;
    const credential = await signInWithEmailAndPassword(
      auth,
      syntheticEmail,
      cleanPassword
    );
    return { user: credential.user, canonicalPhone };
  } catch (err) {
    throw formatPhoneAuthError(err, params.language);
  } finally {
    isSigningIn = false;
  }
};

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.(user);
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.(null);
    }
  });
};

export const observeFirebaseAuth = (
  callback: (user: User | null) => void
): (() => void) => {
  return onAuthStateChanged(auth, callback);
};

function formatGoogleAuthError(err: unknown): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const host =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : '';

  if (code === 'auth/unauthorized-domain') {
    return new Error(
      `ໂດເມນນີ້ (${host}) ຍັງບໍ່ໄດ້ເພີ່ມໃນ Firebase Authentication → Settings → Authorized domains — ກະລຸນາເພີ່ມ "${host}" ໃນ Firebase Console ແລ້ວລອງໃໝ່`
    );
  }
  if (code === 'auth/popup-blocked') {
    return new Error(
      'ບຣາວເຊີບລັອກໜ້າຕ່າງປັອບອັບ Google Sign-In ກະລຸນາກົດອະນຸຍາດປັອບອັບ (Allow Pop-ups) ແລ້ວລອງອີກຄັ້ງ'
    );
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return new Error('ຍົກເລີກການເຂົ້າສູ່ລະບົບ Google ແລ້ວ ກະລຸນາກົດລອງໃໝ່ອີກຄັ້ງ');
  }
  if (err instanceof Error) return err;
  return new Error('ບໍ່ສາມາດເຂົ້າສູ່ລະບົບ Google ໄດ້ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ');
}

export const googleCustomerSignIn = async (): Promise<User> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, customerGoogleProvider);
    return result.user;
  } catch (err) {
    throw formatGoogleAuthError(err);
  } finally {
    isSigningIn = false;
  }
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, workspaceProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('ບໍ່ສາມາດຮັບສິດເຂົ້າເຖິງ Google Workspace ໄດ້ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err) {
    throw formatGoogleAuthError(err);
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const logoutGoogle = async (): Promise<void> => {
  await auth.signOut();
  cachedAccessToken = null;
};

// ==================== NEW-MEMBER REGISTRATION SMS OTP (FIREBASE PHONE AUTH) ====================
// Uses an isolated secondary Firebase App instance so verifying SMS OTP for a new member
// NEVER interrupts the primary auth state or affects any existing accounts.
const PHONE_OTP_APP_NAME = 'minishop-phone-otp-verifier';
let activeRecaptchaVerifier: RecaptchaVerifier | null = null;
let activeConfirmationResult: ConfirmationResult | null = null;
let activeConfirmationPhoneE164: string | null = null;

function getIsolatedPhoneOtpAuth() {
  const existing = getApps().find((a) => a.name === PHONE_OTP_APP_NAME);
  const app = existing ?? initializeApp(firebaseConfig, PHONE_OTP_APP_NAME);
  return getAuth(app);
}

export function resetSmsRecaptcha(): void {
  if (activeRecaptchaVerifier) {
    try {
      activeRecaptchaVerifier.clear();
    } catch {
      // ignore cleanup errors
    }
    activeRecaptchaVerifier = null;
  }
  activeConfirmationResult = null;
  activeConfirmationPhoneE164 = null;
}

/**
 * Checks Firebase Authentication whether this phone number already has a registered account
 * (when Email Enumeration Protection allows lookup).
 */
export async function checkPhoneExistsInFirebaseAuth(rawPhone: string): Promise<boolean> {
  const canonical = normalizePhoneForAuth(rawPhone);
  if (!canonical || canonical.length < 8) return false;
  try {
    const methods = await fetchSignInMethodsForEmail(auth, phoneToAuthEmail(canonical));
    return Array.isArray(methods) && methods.length > 0;
  } catch {
    return false;
  }
}

function formatSmsOtpError(err: unknown, language: AppLanguage = 'lo'): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  if (code === 'auth/invalid-phone-number') {
    return new Error(
      language === 'th'
        ? 'รูปแบบเบอร์โทรศัพท์ สปป.ลาว (+856) ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง'
        : language === 'en'
        ? 'Invalid Laos (+856) phone number format.'
        : language === 'zh'
        ? '老挝 (+856) 手机号码格式无效，请检查'
        : 'ຮູບແບບເບີໂທລະສັບ ສປປ.ລາວ (+856) ບໍ່ຖືກຕ້ອງ ກະລຸນາກວດສອບອີກຄັ້ງ'
    );
  }

  if (code === 'auth/invalid-verification-code') {
    return new Error(
      language === 'th'
        ? 'รหัส OTP 6 หลักไม่ถูกต้อง กรุณาตรวจสอบและลองใหม่'
        : language === 'en'
        ? 'Incorrect 6-digit OTP code. Please try again.'
        : language === 'zh'
        ? '6 位验证码不正确，请核对后重试'
        : 'ລະຫັດ OTP 6 ຫຼັກບໍ່ຖືກຕ້ອງ ກະລຸນາກວດສອບ ແລະ ລອງໃໝ່'
    );
  }

  if (code === 'auth/code-expired') {
    return new Error(
      language === 'th'
        ? 'รหัส OTP หมดอายุแล้ว กรุณากดส่งรหัส OTP ใหม่อีกครั้ง'
        : language === 'en'
        ? 'OTP code has expired. Please request a new code.'
        : language === 'zh'
        ? '验证码已过期，请重新发送'
        : 'ລະຫັດ OTP ໝົດອາຍຸແລ້ວ ກະລຸນາກົດສົ່ງລະຫັດ OTP ໃໝ່ອີກຄັ້ງ'
    );
  }

  if (code === 'auth/too-many-requests' || code === 'auth/quota-exceeded') {
    return new Error(
      language === 'th'
        ? 'ส่งรหัส OTP SMS บ่อยเกินไปหรือเกินโควต้า กรุณารอสักครู่หรือเลือกช่องทาง WhatsApp'
        : language === 'en'
        ? 'Too many SMS requests or quota exceeded. Please wait or try WhatsApp OTP.'
        : language === 'zh'
        ? '短信请求过于频繁或已达限额，请稍后再试或切换 WhatsApp 验证'
        : 'ສົ່ງລະຫັດ OTP SMS ຫຼາຍຄັ້ງເກີນໄປ ກະລຸນາລໍຖ້າສັກຄູ່ ຫຼື ເລືອກຊ່ອງທາງ WhatsApp'
    );
  }

  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/billing-not-enabled' ||
    code === 'auth/configuration-not-found'
  ) {
    return new Error(
      language === 'th'
        ? 'ยังไม่ได้เปิดใช้งาน SMS Phone Auth ใน Firebase Console (Authentication → Sign-in method → Phone) กรุณาเปิดใช้งานหรือเลือกช่องทาง WhatsApp'
        : language === 'en'
        ? 'Firebase Phone Auth is not enabled in Firebase Console (Authentication → Sign-in method → Phone). Enable it or use WhatsApp OTP.'
        : language === 'zh'
        ? '尚未在 Firebase 控制台启用 Phone 短信认证，请先开启或切换 WhatsApp 验证'
        : 'ຍັງບໍ່ໄດ້ເປີດໃຊ້ງານ SMS Phone Auth ໃນ Firebase Console (Authentication → Sign-in method → Phone) ກະລຸນາເປີດໃຊ້ງານ ຫຼື ເລືອກຊ່ອງທາງ WhatsApp'
    );
  }

  if (code === 'auth/unauthorized-domain' || code === 'auth/captcha-check-failed') {
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    return new Error(
      language === 'th'
        ? `โดเมน (${host}) ยังไม่ได้อนุญาตใน Firebase Authentication → Authorized domains สำหรับ SMS OTP กรุณาเพิ่มโดเมนนี้ใน Firebase Console หรือใช้ช่องทาง WhatsApp`
        : language === 'en'
        ? `Domain (${host}) is not authorized for Firebase Phone Auth. Add it in Firebase Console → Authorized domains or use WhatsApp OTP.`
        : `ໂດເມນ (${host}) ຍັງບໍ່ໄດ້ອະນຸຍາດໃນ Firebase Authentication → Authorized domains ສຳລັບ SMS OTP ກະລຸນາເພີ່ມໂດເມນ ຫຼື ໃຊ້ຊ່ອງທາງ WhatsApp`
    );
  }

  if (err instanceof Error && err.message) return err;
  return new Error(
    language === 'th'
      ? 'ไม่สามารถส่งรหัส OTP ทาง SMS ได้ในขณะนี้ กรุณาลองใหม่หรือเลือกช่องทาง WhatsApp'
      : 'ບໍ່ສາມາດສົ່ງລະຫັດ OTP ທາງ SMS ໄດ້ໃນຂະນະນີ້ ກະລຸນາລອງໃໝ່ ຫຼື ເລືອກຊ່ອງທາງ WhatsApp'
  );
}

/**
 * Sends a 6-digit SMS OTP to a Laos (+856) phone number using Firebase Phone Auth.
 */
export async function sendFirebaseSmsOtp(
  rawPhone: string,
  recaptchaContainerId: string,
  language: AppLanguage = 'lo'
): Promise<{ e164Phone: string }> {
  const formatted = formatLaoPhoneE164(rawPhone);
  if (!formatted.isValid) {
    throw formatSmsOtpError({ code: 'auth/invalid-phone-number' }, language);
  }

  const otpAuth = getIsolatedPhoneOtpAuth();
  otpAuth.languageCode = language === 'th' ? 'th' : language === 'zh' ? 'zh-CN' : language === 'en' ? 'en' : 'lo';

  resetSmsRecaptcha();

  const containerEl =
    typeof document !== 'undefined' ? document.getElementById(recaptchaContainerId) : null;
  if (!containerEl) {
    throw formatSmsOtpError(new Error('reCAPTCHA container missing'), language);
  }
  containerEl.innerHTML = '';

  try {
    activeRecaptchaVerifier = new RecaptchaVerifier(otpAuth, recaptchaContainerId, {
      size: 'invisible',
    });
    const confirmation = await signInWithPhoneNumber(
      otpAuth,
      formatted.e164,
      activeRecaptchaVerifier
    );
    activeConfirmationResult = confirmation;
    activeConfirmationPhoneE164 = formatted.e164;
    return { e164Phone: formatted.e164 };
  } catch (err) {
    resetSmsRecaptcha();
    throw formatSmsOtpError(err, language);
  }
}

/**
 * Verifies the 6-digit SMS OTP code against Firebase Phone Auth and immediately cleans up
 * the isolated verifier session so primary Email/Password registration remains clean.
 */
export async function verifyFirebaseSmsOtp(
  otpCode: string,
  expectedE164Phone: string,
  language: AppLanguage = 'lo'
): Promise<{ verified: true; e164Phone: string }> {
  const cleanCode = otpCode.replace(/\D/g, '');
  if (cleanCode.length !== 6) {
    throw formatSmsOtpError({ code: 'auth/invalid-verification-code' }, language);
  }
  if (!activeConfirmationResult || activeConfirmationPhoneE164 !== expectedE164Phone) {
    throw formatSmsOtpError({ code: 'auth/code-expired' }, language);
  }

  try {
    await activeConfirmationResult.confirm(cleanCode);
    // Clean up temporary phone-auth verifier session immediately
    const otpAuth = getIsolatedPhoneOtpAuth();
    await otpAuth.signOut().catch(() => {});
    resetSmsRecaptcha();
    return { verified: true, e164Phone: expectedE164Phone };
  } catch (err) {
    throw formatSmsOtpError(err, language);
  }
}
