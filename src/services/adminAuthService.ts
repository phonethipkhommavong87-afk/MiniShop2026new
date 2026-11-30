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
  adminId?: string;
  phone?: string;
  displayName?: string;
  expiresAt?: number;
}

export const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // Exactly 7 days (1 week)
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
  return cleanId === WHITELISTED_ADMIN_ID && cleanPhone === WHITELISTED_ADMIN_PHONE;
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
    // Enforce hard 7-day cap from current time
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

// Immediately purge any legacy multi-admin storage on module load
purgeLegacyAdminStorage();
const initialStored = readPersistedStrictAdminSession();
if (initialStored) {
  inMemoryAdminSession = {
    authenticated: true,
    adminId: initialStored.adminId,
    phone: initialStored.phone,
    displayName: initialStored.displayName || 'Admin',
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
          adminId: WHITELISTED_ADMIN_ID,
          phone: WHITELISTED_ADMIN_PHONE,
          displayName: serverSession.displayName || 'Admin',
          expiresAt: serverSession.expiresAt,
        };
        inMemoryAdminSession = normalized;
        persistStrictAdminSession({
          ...normalized,
          token: inMemoryAdminToken || persisted?.token,
        });
        return normalized;
      }
      // Server says unauthenticated / expired / revoked -> kick immediately
      inMemoryAdminToken = null;
      inMemoryAdminSession = null;
      persistStrictAdminSession(null);
      return { authenticated: false };
    }
  } catch {
    // Only fall back to persisted 7-day whitelisted session if Express API is unreachable (static deploy)
  }

  if (isValidWhitelistedAdminSession(inMemoryAdminSession)) {
    return inMemoryAdminSession!;
  }
  if (persisted && isValidWhitelistedAdminSession(persisted)) {
    const restored: AdminSessionState = {
      authenticated: true,
      adminId: WHITELISTED_ADMIN_ID,
      phone: WHITELISTED_ADMIN_PHONE,
      displayName: persisted.displayName || 'Admin',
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
}): Promise<AdminSessionState> {
  purgeLegacyAdminStorage();
  const cleanPhone = normalizePhoneDigits(params.phone);
  const cleanAdminId = cleanAdminIdStrict(params.adminId);
  const cleanPass = normalizePasswordInput(params.password);

  if (!cleanPhone || !cleanAdminId || !cleanPass) {
    throw new Error(
      'ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບທັງ 3 ຊ່ອງ: ເບີໂທລະສັບ, Admin ID ແລະ ລະຫັດຜ່ານ'
    );
  }

  // 1) Primary verification on Express backend
  try {
    const res = await fetch('/api/admin/login-phone', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({
        phone: cleanPhone,
        adminId: cleanAdminId,
        password: cleanPass,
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
          adminId: WHITELISTED_ADMIN_ID,
          phone: WHITELISTED_ADMIN_PHONE,
          displayName: data.displayName || 'Admin',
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
          'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ — ຕ້ອງປ້ອນເບີໂທລະສັບ, Admin ID ແລະ ລະຫັດຜ່ານໃຫ້ຕົງກັນທັງ 3 ຢ່າງ'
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

  // 2) Static-hosting fallback (when Express /api/* is not mounted) — checks salted SHA-256 of all 3 fields
  const digest = await sha256Hex(
    `${STATIC_ADMIN_SALT}:${cleanPhone}|${cleanAdminId}|${cleanPass}`
  );
  if (
    cleanPhone === WHITELISTED_ADMIN_PHONE &&
    cleanAdminId === WHITELISTED_ADMIN_ID &&
    digest === STATIC_ADMIN_ALL3_DIGEST
  ) {
    const session: AdminSessionState = {
      authenticated: true,
      adminId: WHITELISTED_ADMIN_ID,
      phone: WHITELISTED_ADMIN_PHONE,
      displayName: 'Admin',
      expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
    };
    inMemoryAdminSession = session;
    persistStrictAdminSession(session);
    return session;
  }

  throw new Error(
    'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ — ຕ້ອງປ້ອນເບີໂທລະສັບ, Admin ID ແລະ ລະຫັດຜ່ານໃຫ້ຕົງກັນທັງ 3 ຢ່າງ'
  );
}

// Legacy alias kept for compatibility — enforces all 3 fields
export async function loginAdminByPhone(params: {
  phone: string;
  adminId?: string;
  password: string;
}): Promise<AdminSessionState> {
  return loginAdminWithCredentials({
    phone: params.phone,
    adminId: params.adminId || '',
    password: params.password,
  });
}

export async function loginAdminAccount(params: {
  phone?: string;
  password: string;
  adminId?: string;
}): Promise<AdminSessionState> {
  return loginAdminWithCredentials({
    phone: params.phone || '',
    adminId: params.adminId || '',
    password: params.password,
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

  // Static deployment fallback
  const digest = await sha256Hex(`${STATIC_ADMIN_SALT}:${cleanPass}`);
  if (digest === STATIC_ADMIN_PASS_DIGEST) {
    return true;
  }
  throw new Error('ລະຫັດຜ່ານແອັດມິນບໍ່ຖືກຕ້ອງ');
}

// Disabled admin registration & alternate login endpoints (single whitelisted admin only)
export async function registerAdminByPhone(
  _params?: unknown
): Promise<AdminSessionState> {
  throw new Error(
    'ປິດການສະໝັກສະມາຊິກແອັດມິນແລ້ວ — ອະນຸຍາດສະເພາະບັນຊີແອັດມິນຫຼັກເທົ່ານັ້ນ'
  );
}

export async function claimInitialAdminAccount(
  _params?: unknown
): Promise<AdminSessionState> {
  throw new Error(
    'ປິດການສະໝັກ ແລະ ຕັ້ງຄ່າບັນຊີແອັດມິນເພີ່ມເຕີມແລ້ວ'
  );
}

export async function createAdminApprovalRequest(
  _params?: unknown
): Promise<AdminApprovalRequestCreated> {
  throw new Error(
    'ປິດການຂໍສິດແອັດມິນເພີ່ມເຕີມແລ້ວ — ອະນຸຍາດສະເພາະບັນຊີແອັດມິນຫຼັກເທົ່ານັ້ນ'
  );
}

export async function previewAdminApprovalRequest(
  _approvalToken?: string,
  _approvalRequestId?: string | null
): Promise<AdminApprovalPreview> {
  return {
    valid: false,
    error: 'ປິດລະບົບຄຳຂໍສິດແອັດມິນເພີ່ມເຕີມແລ້ວ',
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
  throw new Error('ປິດການອະນຸມັດບັນຊີແອັດມິນເພີ່ມເຕີມແລ້ວ');
}

export async function rejectAdminApprovalRequest(
  _params?: unknown
): Promise<void> {
  throw new Error('ປິດລະບົບຄຳຂໍສິດແອັດມິນແລ້ວ');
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
    'ກະລຸນາເຂົ້າສູ່ລະບົບແອັດມິນດ້ວຍເບີໂທລະສັບ, Admin ID ແລະ ລະຫັດຜ່ານໃຫ້ຄົບທັງ 3 ຊ່ອງ'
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
