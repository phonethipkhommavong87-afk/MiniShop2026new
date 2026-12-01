import {
  AdminLoginMode,
  AdminRole,
  ManagedAdminAccount,
} from '../types/shop';
import { BOOTSTRAPPED_ADMIN_EMAIL } from './firebaseDb';

export interface AdminAuthStatus {
  configuredByEnv: boolean;
  claimed: boolean;
  approvedCount?: number;
  ownerEmail?: string;
  requiresSetup: boolean;
  serverlessMode?: boolean;
}

export interface AdminApprovalRequestCreated {
  requestId: string;
  approvalToken: string;
  approvalUrl: string;
  adminId: string;
  phone: string;
  ownerEmail: string;
  createdAt: number;
  expiresAt: number;
  storageMode?: 'server' | 'firestore';
}

export interface AdminApprovalPreview {
  valid: boolean;
  requiresOwnerSignIn?: boolean;
  requestId?: string;
  status?: 'pending' | 'approved' | 'rejected' | 'expired';
  adminId?: string;
  phone?: string;
  createdAt?: number;
  expiresAt?: number;
  resolvedAt?: number;
  ownerEmail?: string;
  error?: string;
}

export interface AdminApprovalStatusPoll {
  status: 'pending' | 'approved' | 'rejected' | 'expired' | 'not_found';
  adminId?: string;
  phone?: string;
  approvedAt?: number;
}

export interface AdminSessionState {
  authenticated: boolean;
  accountId?: string;
  adminId?: string;
  phone?: string;
  displayName?: string;
  role?: AdminRole;
  storeId?: string;
  storeName?: string;
  shopType?: import('../types/shop').ShopType;
  expiresAt?: number;
}

export const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days (1 week)
export const WHITELISTED_ADMIN_PHONE = '02097315462';
export const WHITELISTED_ADMIN_ID = 'Admin-2005';

// Salted SHA-256 verification digests used ONLY if Node/Express /api/* is unavailable (static deployment)
const STATIC_ADMIN_SALT = 'minishop-single-admin-v1';
const STATIC_ADMIN_ALL3_DIGEST =
  '22a9a4a61110d84b0f98d14070ea2ce2f96a677a0adcc85bc7dc177f82b30195';
const STATIC_ADMIN_PASS_DIGEST =
  '1852beed68718365b59e9b205da4424d4f4db65072e0be0afcf21e0faab44f9f';

const LEGACY_ADMIN_ACCOUNTS_KEY = 'minishop_simple_admin_accounts_v1';
const LEGACY_ADMIN_SESSION_KEY = 'minishop_simple_admin_session_v1';
const STRICT_ADMIN_SESSION_KEY = 'minishop_strict_admin_session_v2';

interface PersistedStrictAdminSession extends AdminSessionState {
  token?: string;
}

let inMemoryAdminToken: string | null = null;
let inMemoryAdminSession: AdminSessionState | null = null;

function toAsciiDigits(raw: string): string {
  return raw
    .replace(/[๐-๙]/g, (ch) => String(ch.charCodeAt(0) - 0x0e50))
    .replace(/[໐-໙]/g, (ch) => String(ch.charCodeAt(0) - 0x0ed0))
    .replace(/[０-９]/g, (ch) => String(ch.charCodeAt(0) - 0xff10));
}

function normalizePhoneDigits(raw: string): string {
  const digits = toAsciiDigits(raw).replace(/\D/g, '');
  if (!digits) return '';
  if (/^008560?[23]0\d{7,8}$/.test(digits)) {
    return digits.replace(/^008560?/, '0');
  }
  if (/^8560?[23]0\d{7,8}$/.test(digits)) {
    return digits.replace(/^8560?/, '0');
  }
  if (/^20\d{8}$/.test(digits)) {
    return `0${digits}`;
  }
  if (/^30\d{7}$/.test(digits)) {
    return `0${digits}`;
  }
  return digits;
}

function cleanAdminIdStrict(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, '-')
    .trim();
}

function normalizePasswordInput(raw: string): string {
  return toAsciiDigits(raw)
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

function isApiEndpointUnavailable(res: Response): boolean {
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('application/json')) return true;
  if (res.status === 404 || res.status === 405 || res.status === 502) return true;
  return false;
}

export function isValidWhitelistedAdminSession(
  session: AdminSessionState | null | undefined
): boolean {
  if (!session || !session.authenticated) return false;
  if (typeof session.expiresAt !== 'number' || Date.now() >= session.expiresAt) {
    return false;
  }
  const cleanId = cleanAdminIdStrict(session.adminId || '');
  const cleanPhone = normalizePhoneDigits(session.phone || '');
  if (!cleanId || !cleanPhone) return false;

  // Super Admin session
  if (cleanId === WHITELISTED_ADMIN_ID && cleanPhone === WHITELISTED_ADMIN_PHONE) {
    return true;
  }
  // Approved Managed Admin or Shop Owner session (verified by Express server)
  if (
    session.accountId &&
    (session.role === 'admin' || session.role === 'shop_owner')
  ) {
    if (session.role === 'shop_owner' && !session.storeId) return false;
    return true;
  }
  return false;
}

export function getEffectiveSessionRole(session: AdminSessionState | null | undefined): AdminRole {
  if (!session || !session.authenticated) return 'shop_owner';
  if (session.role === 'super_admin' || session.role === 'admin' || session.role === 'shop_owner') {
    return session.role;
  }
  const cleanId = cleanAdminIdStrict(session.adminId || '');
  const cleanPhone = normalizePhoneDigits(session.phone || '');
  if (cleanId === WHITELISTED_ADMIN_ID && cleanPhone === WHITELISTED_ADMIN_PHONE) {
    return 'super_admin';
  }
  return 'shop_owner';
}

function purgeLegacyAdminStorage(): void {
  try {
    localStorage.removeItem(LEGACY_ADMIN_ACCOUNTS_KEY);
    localStorage.removeItem(LEGACY_ADMIN_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

export function readPersistedStrictAdminSession(): PersistedStrictAdminSession | null {
  purgeLegacyAdminStorage();
  try {
    const raw = localStorage.getItem(STRICT_ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedStrictAdminSession;
    if (!isValidWhitelistedAdminSession(parsed)) {
      localStorage.removeItem(STRICT_ADMIN_SESSION_KEY);
      return null;
    }
    if (parsed.expiresAt && parsed.expiresAt > Date.now() + ADMIN_SESSION_TTL_MS + 60_000) {
      localStorage.removeItem(STRICT_ADMIN_SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function persistStrictAdminSession(
  session: PersistedStrictAdminSession | null
): void {
  purgeLegacyAdminStorage();
  try {
    if (!session || !isValidWhitelistedAdminSession(session)) {
      localStorage.removeItem(STRICT_ADMIN_SESSION_KEY);
      return;
    }
    localStorage.setItem(STRICT_ADMIN_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

purgeLegacyAdminStorage();
const initialStored = readPersistedStrictAdminSession();
if (initialStored) {
  inMemoryAdminSession = {
    authenticated: true,
    accountId: initialStored.accountId || 'super_admin',
    adminId: initialStored.adminId,
    phone: initialStored.phone,
    displayName: initialStored.displayName || 'Admin',
    role: getEffectiveSessionRole(initialStored),
    storeId: initialStored.storeId,
    storeName: initialStored.storeName,
    shopType: initialStored.shopType,
    expiresAt: initialStored.expiresAt,
  };
  if (typeof initialStored.token === 'string' && initialStored.token) {
    inMemoryAdminToken = initialStored.token;
  }
}

export function getAdminAuthHeaders(includeJson = true): HeadersInit {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (!inMemoryAdminToken) {
    const persisted = readPersistedStrictAdminSession();
    if (persisted?.token) {
      inMemoryAdminToken = persisted.token;
    }
  }
  if (inMemoryAdminToken) {
    headers.Authorization = `Bearer ${inMemoryAdminToken}`;
  }
  return headers;
}

export async function fetchAdminStatus(): Promise<AdminAuthStatus> {
  return {
    configuredByEnv: true,
    claimed: true,
    approvedCount: 1,
    ownerEmail: BOOTSTRAPPED_ADMIN_EMAIL,
    requiresSetup: false,
  };
}

export async function fetchAdminSession(): Promise<AdminSessionState> {
  purgeLegacyAdminStorage();
  const persisted = readPersistedStrictAdminSession();
  if (persisted?.token && !inMemoryAdminToken) {
    inMemoryAdminToken = persisted.token;
  }

  try {
    const res = await fetch('/api/admin/session', {
      credentials: 'include',
      cache: 'no-store',
      headers: getAdminAuthHeaders(false),
    });
    if (!isApiEndpointUnavailable(res) && res.ok) {
      const serverSession = (await res.json()) as AdminSessionState;
      if (isValidWhitelistedAdminSession(serverSession)) {
        const normalized: AdminSessionState = {
          authenticated: true,
          accountId: serverSession.accountId || 'super_admin',
          adminId: serverSession.adminId,
          phone: serverSession.phone,
          displayName: serverSession.displayName || 'Admin',
          role: getEffectiveSessionRole(serverSession),
          storeId: serverSession.storeId,
          storeName: serverSession.storeName,
          shopType: serverSession.shopType,
          expiresAt: serverSession.expiresAt,
        };
        inMemoryAdminSession = normalized;
        persistStrictAdminSession({
          ...normalized,
          token: inMemoryAdminToken || persisted?.token,
        });
        return normalized;
      }
      inMemoryAdminToken = null;
      inMemoryAdminSession = null;
      persistStrictAdminSession(null);
      return { authenticated: false };
    }
  } catch {
    // Fallback only if Express API is unreachable (static deploy)
  }

  if (isValidWhitelistedAdminSession(inMemoryAdminSession)) {
    return inMemoryAdminSession!;
  }
  if (persisted && isValidWhitelistedAdminSession(persisted)) {
    const restored: AdminSessionState = {
      authenticated: true,
      accountId: persisted.accountId || 'super_admin',
      adminId: persisted.adminId,
      phone: persisted.phone,
      displayName: persisted.displayName || 'Admin',
      role: getEffectiveSessionRole(persisted),
      storeId: persisted.storeId,
      storeName: persisted.storeName,
      shopType: persisted.shopType,
      expiresAt: persisted.expiresAt,
    };
    inMemoryAdminSession = restored;
    return restored;
  }
  inMemoryAdminToken = null;
  inMemoryAdminSession = null;
  persistStrictAdminSession(null);
  return { authenticated: false };
}

export async function loginAdminWithCredentials(params: {
  phone: string;
  adminId: string;
  password: string;
  loginMode?: AdminLoginMode;
}): Promise<AdminSessionState> {
  purgeLegacyAdminStorage();
  const cleanPhone = normalizePhoneDigits(params.phone);
  const cleanAdminId = cleanAdminIdStrict(params.adminId);
  const cleanPass = normalizePasswordInput(params.password);
  const loginMode: AdminLoginMode =
    params.loginMode === 'shop_owner' ? 'shop_owner' : 'admin';

  if (!cleanPhone || !cleanAdminId || !cleanPass) {
    throw new Error(
      'ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບທັງ 3 ຊ່ອງ: ເບີໂທລະສັບ, ID ແລະ ລະຫັດຜ່ານ'
    );
  }

  try {
    const res = await fetch('/api/admin/login-phone', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({
        phone: cleanPhone,
        adminId: cleanAdminId,
        password: cleanPass,
        loginMode,
      }),
    });
    if (!isApiEndpointUnavailable(res)) {
      const data = (await res.json().catch(() => ({}))) as AdminSessionState & {
        token?: string;
        error?: string;
      };
      if (res.ok && isValidWhitelistedAdminSession(data)) {
        if (typeof data.token === 'string' && data.token) {
          inMemoryAdminToken = data.token;
        }
        const session: AdminSessionState = {
          authenticated: true,
          accountId: data.accountId || 'super_admin',
          adminId: data.adminId,
          phone: data.phone,
          displayName: data.displayName || 'Admin',
          role: getEffectiveSessionRole(data),
          storeId: data.storeId,
          storeName: data.storeName,
          shopType: data.shopType,
          expiresAt: data.expiresAt || Date.now() + ADMIN_SESSION_TTL_MS,
        };
        inMemoryAdminSession = session;
        persistStrictAdminSession({
          ...session,
          token: inMemoryAdminToken || undefined,
        });
        return session;
      }
      throw new Error(
        data.error ||
          'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ — ກະລຸນາກວດສອບເບີໂທລະສັບ, ID ແລະ ລະຫັດຜ່ານ'
      );
    }
  } catch (err) {
    if (
      err instanceof Error &&
      !err.message.includes('Failed to fetch') &&
      !err.message.includes('Load failed') &&
      !err.message.includes('NetworkError')
    ) {
      throw err;
    }
  }

  // Static-hosting fallback (Super Admin only, admin mode only)
  const digest = await sha256Hex(
    `${STATIC_ADMIN_SALT}:${cleanPhone}|${cleanAdminId}|${cleanPass}`
  );
  if (
    loginMode === 'admin' &&
    cleanPhone === WHITELISTED_ADMIN_PHONE &&
    cleanAdminId === WHITELISTED_ADMIN_ID &&
    digest === STATIC_ADMIN_ALL3_DIGEST
  ) {
    const session: AdminSessionState = {
      authenticated: true,
      accountId: 'super_admin',
      adminId: WHITELISTED_ADMIN_ID,
      phone: WHITELISTED_ADMIN_PHONE,
      displayName: 'Super Admin',
      role: 'super_admin',
      expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
    };
    inMemoryAdminSession = session;
    persistStrictAdminSession(session);
    return session;
  }

  throw new Error(
    'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ — ກະລຸນາກວດສອບເບີໂທລະສັບ, ID ແລະ ລະຫັດຜ່ານ'
  );
}

// Legacy aliases kept for compatibility
export async function loginAdminByPhone(params: {
  phone: string;
  adminId?: string;
  password: string;
  loginMode?: AdminLoginMode;
}): Promise<AdminSessionState> {
  return loginAdminWithCredentials({
    phone: params.phone,
    adminId: params.adminId || '',
    password: params.password,
    loginMode: params.loginMode,
  });
}

export async function loginAdminAccount(params: {
  phone?: string;
  password: string;
  adminId?: string;
  loginMode?: AdminLoginMode;
}): Promise<AdminSessionState> {
  return loginAdminWithCredentials({
    phone: params.phone || '',
    adminId: params.adminId || '',
    password: params.password,
    loginMode: params.loginMode,
  });
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  const cleanPass = normalizePasswordInput(password);
  if (!cleanPass) {
    throw new Error('ລະຫັດຜ່ານແອັດມິນບໍ່ຖືກຕ້ອງ');
  }
  try {
    const res = await fetch('/api/admin/verify-password', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({ password: cleanPass }),
    });
    if (!isApiEndpointUnavailable(res)) {
      const data = (await res.json().catch(() => ({}))) as {
        verified?: boolean;
        error?: string;
      };
      if (res.ok && data.verified) return true;
      throw new Error(data.error || 'ລະຫັດຜ່ານແອັດມິນບໍ່ຖືກຕ້ອງ');
    }
  } catch (err) {
    if (
      err instanceof Error &&
      !err.message.includes('Failed to fetch') &&
      !err.message.includes('Load failed') &&
      !err.message.includes('NetworkError')
    ) {
      throw err;
    }
  }

  const digest = await sha256Hex(`${STATIC_ADMIN_SALT}:${cleanPass}`);
  if (digest === STATIC_ADMIN_PASS_DIGEST) {
    return true;
  }
  throw new Error('ລະຫັດຜ່ານແອັດມິນບໍ່ຖືກຕ້ອງ');
}

// =========================================================================
// MANAGED ADMIN & SHOP OWNER ACCOUNTS API
// =========================================================================

export async function fetchManagedAdminAccounts(): Promise<ManagedAdminAccount[]> {
  const res = await fetch('/api/admin/accounts', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers: getAdminAuthHeaders(false),
  });
  const data = (await res.json().catch(() => ({}))) as {
    accounts?: ManagedAdminAccount[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'ບໍ່ສາມາດໂຫຼດລາຍຊື່ຜູ້ດູແລລະບົບໄດ້');
  }
  return Array.isArray(data.accounts) ? data.accounts : [];
}

export async function createManagedAdminAccount(payload: {
  displayName: string;
  phone: string;
  adminId: string;
  password: string;
  role: 'admin' | 'shop_owner';
  shopType?: import('../types/shop').ShopType;
  storeId?: string;
  storeName?: string;
  bankId?: import('../types/shop').CustomerBankId;
  bankName?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
}): Promise<ManagedAdminAccount> {
  const res = await fetch('/api/admin/accounts', {
    method: 'POST',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    account?: ManagedAdminAccount;
    error?: string;
  };
  if (!res.ok || !data.account) {
    throw new Error(data.error || 'ບໍ່ສາມາດສ້າງບັນຊີໄດ້');
  }
  return data.account;
}

export async function approveManagedAdminAccount(
  id: string,
  superAdminPassword: string
): Promise<ManagedAdminAccount> {
  const res = await fetch(`/api/admin/accounts/${encodeURIComponent(id)}/approve`, {
    method: 'POST',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify({ superAdminPassword }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    account?: ManagedAdminAccount;
    error?: string;
  };
  if (!res.ok || !data.account) {
    throw new Error(data.error || 'ບໍ່ສາມາດອະນຸມັດສິດບັນຊີໄດ້');
  }
  return data.account;
}

export async function updateManagedAdminAccount(
  id: string,
  payload: {
    displayName?: string;
    phone?: string;
    adminId?: string;
    role?: 'admin' | 'shop_owner';
    shopType?: import('../types/shop').ShopType;
    storeId?: string;
    storeName?: string;
    bankId?: import('../types/shop').CustomerBankId;
    bankName?: string;
    bankAccountName?: string;
    bankAccountNumber?: string;
    status?: 'active' | 'suspended';
    newPassword?: string;
  }
): Promise<ManagedAdminAccount> {
  const res = await fetch(`/api/admin/accounts/${encodeURIComponent(id)}`, {
    method: 'PUT',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    account?: ManagedAdminAccount;
    error?: string;
  };
  if (!res.ok || !data.account) {
    throw new Error(data.error || 'ບໍ່ສາມາດບັນທຶກການແກ້ໄຂບັນຊີໄດ້');
  }
  return data.account;
}

export async function deleteManagedAdminAccount(id: string): Promise<void> {
  const res = await fetch(`/api/admin/accounts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: getAdminAuthHeaders(false),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'ບໍ່ສາມາດລົບບັນຊີໄດ້');
  }
}

export async function fetchGeneratedShopCode(
  shopType: import('../types/shop').ShopType = 'general'
): Promise<string> {
  try {
    const res = await fetch(
      `/api/admin/generate-shop-code?shopType=${encodeURIComponent(shopType)}`,
      {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: getAdminAuthHeaders(false),
      }
    );
    if (res.ok) {
      const data = (await res.json().catch(() => ({}))) as { shopCode?: string };
      if (typeof data.shopCode === 'string' && data.shopCode.trim()) {
        return data.shopCode.trim();
      }
    }
  } catch {
    // fallback below
  }
  const prefix = shopType === 'game_topup' ? 'GAMESHOP' : 'SHOP';
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `${prefix}-${rand}`;
}

// Disabled legacy self-registration endpoints kept for backwards-compatible imports
export async function registerAdminByPhone(
  _params?: unknown
): Promise<AdminSessionState> {
  throw new Error(
    'ປິດການສະໝັກສະມາຊິກແອັດມິນດ້ວຍຕົນເອງ — ໃຫ້ແອັດມິນຫຼັກເພີ່ມໃນເມນູຈັດການແອັດມິນ'
  );
}

export async function claimInitialAdminAccount(
  _params?: unknown
): Promise<AdminSessionState> {
  throw new Error('ປິດການຕັ້ງຄ່າບັນຊີແອັດມິນຈາກພາຍນອກແລ້ວ');
}

export async function createAdminApprovalRequest(
  _params?: unknown
): Promise<AdminApprovalRequestCreated> {
  throw new Error('ປິດການຂໍສິດແອັດມິນຈາກພາຍນອກແລ້ວ');
}

export async function previewAdminApprovalRequest(
  _approvalToken?: string,
  _approvalRequestId?: string | null
): Promise<AdminApprovalPreview> {
  return {
    valid: false,
    error: 'ປິດລະບົບຄຳຂໍສິດແອັດມິນຈາກພາຍນອກແລ້ວ',
  };
}

export async function fetchAdminApprovalRequestStatus(
  _requestId?: string
): Promise<AdminApprovalStatusPoll> {
  return { status: 'not_found' };
}

export async function approveAdminApprovalRequest(
  _params?: unknown
): Promise<
  AdminSessionState & { approvedByEmail?: string; approvedAt?: number }
> {
  throw new Error('ກະລຸນາອະນຸມັດຜ່ານເມນູຈັດການແອັດມິນໂດຍແອັດມິນຫຼັກ');
}

export async function rejectAdminApprovalRequest(
  _params?: unknown
): Promise<void> {
  throw new Error('ປິດລະບົບຄຳຂໍສິດແອັດມິນຈາກພາຍນອກແລ້ວ');
}

export async function recordAdminApprovalSheet(
  _params?: unknown
): Promise<void> {
  // no-op
}

export async function loginAdminWithGoogle(
  _params?: unknown
): Promise<AdminSessionState> {
  throw new Error(
    'ກະລຸນາເຂົ້າສູ່ລະບົບຫຼັງບ້ານດ້ວຍເບີໂທລະສັບ, ID ແລະ ລະຫັດຜ່ານໃຫ້ຄົບທັງ 3 ຊ່ອງ'
  );
}

export async function resetAdminCredentialsWithGoogle(
  _params?: unknown
): Promise<AdminSessionState> {
  throw new Error('ປິດການປ່ຽນແປງບັນຊີແອັດມິນຫຼັກແລ້ວ');
}

export function readPersistedSimpleAdminSession(): AdminSessionState | null {
  return readPersistedStrictAdminSession();
}

export async function logoutAdminAccount(): Promise<void> {
  const headers = getAdminAuthHeaders(false);
  inMemoryAdminToken = null;
  inMemoryAdminSession = null;
  persistStrictAdminSession(null);
  await fetch('/api/admin/logout', {
    method: 'POST',
    credentials: 'include',
    headers,
  }).catch(() => {
    // ignore network errors on logout
  });
}
