import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth } from './firebaseAuth';
import { BOOTSTRAPPED_ADMIN_EMAIL, db } from './firebaseDb';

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

const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ADMIN_APPROVAL_TTL_MS = 30 * 60 * 1000;

// In-memory Bearer token & serverless cloud session (Never stored in localStorage or sessionStorage)
let inMemoryAdminToken: string | null = null;
let inMemoryCloudAdminSession: AdminSessionState | null = null;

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

function normalizeAdminId(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, '-')
    .replace(/\s+/g, '')
    .trim()
    .toLowerCase();
}

function cleanDisplayAdminId(raw: string): string {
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

function maskPhoneForStorage(phone: string): string {
  const clean = normalizePhoneDigits(phone);
  if (clean.length <= 6) return clean || '****';
  return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

async function deriveAdminAccessKeyHash(
  kind: 'id' | 'phone',
  identifier: string,
  password: string
): Promise<string> {
  const normId =
    kind === 'id' ? normalizeAdminId(identifier) : normalizePhoneDigits(identifier);
  const normPass = normalizePasswordInput(password);
  const saltBytes = new TextEncoder().encode(`minishop-admin-${kind}-v1:${normId}`);
  const passBytes = new TextEncoder().encode(normPass);
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    passBytes,
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

function generateRandomHex(byteLen: number): string {
  const buf = new Uint8Array(byteLen);
  window.crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

function generateRandomTokenUrlSafe(byteLen: number): string {
  const buf = new Uint8Array(byteLen);
  window.crypto.getRandomValues(buf);
  return bytesToBase64Url(buf);
}

function isApiEndpointUnavailable(res: Response): boolean {
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('application/json')) return true;
  if (res.status === 404 || res.status === 405 || res.status === 502) return true;
  return false;
}

export function getAdminAuthHeaders(includeJson = true): HeadersInit {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (inMemoryAdminToken) {
    headers.Authorization = `Bearer ${inMemoryAdminToken}`;
  }
  return headers;
}

export async function fetchAdminStatus(): Promise<AdminAuthStatus> {
  try {
    const res = await fetch('/api/admin/status', {
      credentials: 'include',
      cache: 'no-store',
    });
    if (isApiEndpointUnavailable(res) || !res.ok) {
      return {
        configuredByEnv: false,
        claimed: true,
        ownerEmail: BOOTSTRAPPED_ADMIN_EMAIL,
        requiresSetup: false,
        serverlessMode: true,
      };
    }
    return (await res.json()) as AdminAuthStatus;
  } catch {
    return {
      configuredByEnv: false,
      claimed: true,
      ownerEmail: BOOTSTRAPPED_ADMIN_EMAIL,
      requiresSetup: false,
      serverlessMode: true,
    };
  }
}

export async function fetchAdminSession(): Promise<AdminSessionState> {
  try {
    const res = await fetch('/api/admin/session', {
      credentials: 'include',
      cache: 'no-store',
      headers: getAdminAuthHeaders(false),
    });
    if (!isApiEndpointUnavailable(res) && res.ok) {
      const serverSession = (await res.json()) as AdminSessionState;
      if (serverSession.authenticated) {
        return serverSession;
      }
    }
  } catch {
    // fallback to in-memory cloud session below
  }
  if (
    inMemoryCloudAdminSession?.authenticated &&
    (!inMemoryCloudAdminSession.expiresAt ||
      Date.now() < inMemoryCloudAdminSession.expiresAt)
  ) {
    return inMemoryCloudAdminSession;
  }
  const persisted = readPersistedSimpleAdminSession();
  if (persisted?.authenticated) {
    inMemoryCloudAdminSession = persisted;
    return persisted;
  }
  return { authenticated: false };
}

export async function createAdminApprovalRequest(params: {
  phone: string;
  password: string;
  adminId: string;
  requesterUid?: string;
}): Promise<AdminApprovalRequestCreated> {
  const cleanPhone = normalizePhoneDigits(params.phone);
  const cleanPass = normalizePasswordInput(params.password);
  const cleanId = cleanDisplayAdminId(params.adminId);

  if (cleanPhone.length < 8 || cleanPass.length < 6 || cleanId.length < 3) {
    throw new Error(
      'ກະລຸນາປ້ອນເບີໂທລະສັບ (ຢ່າງໜ້ອຍ 8 ຫຼັກ), ລະຫັດຜ່ານ (ຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ) ແລະ ເລກໄອດີແອັດມິນໃຫ້ຄົບຖ້ວນ'
    );
  }

  // Always compute salted PBKDF2-SHA256 keys (never plaintext password) for cross-domain Firestore login
  const [keyByAdminId, keyByPhone] = await Promise.all([
    deriveAdminAccessKeyHash('id', cleanId, cleanPass),
    deriveAdminAccessKeyHash('phone', cleanPhone, cleanPass),
  ]);

  // 1) Try Express server first when hosted on Node/AI Studio
  let serverResult: AdminApprovalRequestCreated | null = null;
  try {
    const res = await fetch('/api/admin/approval-requests', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({
        phone: cleanPhone,
        password: cleanPass,
        adminId: cleanId,
      }),
    });
    if (!isApiEndpointUnavailable(res)) {
      const data = (await res.json().catch(() => ({}))) as Partial<AdminApprovalRequestCreated> & {
        error?: string;
      };
      if (!res.ok || !data.requestId || !data.approvalUrl) {
        throw new Error(data.error || 'ບໍ່ສາມາດສ້າງຄຳຂໍອະນຸມັດແອັດມິນໄດ້');
      }
      serverResult = {
        ...(data as AdminApprovalRequestCreated),
        storageMode: 'server',
      };
    }
  } catch (err) {
    // Re-throw real validation/rate-limit errors from Express; fall through on network/404
    if (
      err instanceof Error &&
      !err.message.includes('Failed to fetch') &&
      !err.message.includes('Load failed') &&
      !err.message.includes('NetworkError')
    ) {
      throw err;
    }
  }

  // 2) Write to Firestore as well (mandatory on Vercel static hosting, and keeps both deployments synced!)
  const uid = params.requesterUid || auth.currentUser?.uid || '';
  const isVerifiedAuth = Boolean(auth.currentUser?.emailVerified && uid);

  if (serverResult) {
    // Also mirror into Firestore if authenticated so approval works even if opened on Vercel
    if (isVerifiedAuth) {
      try {
        const tokenHash = await sha256Hex(serverResult.approvalToken);
        await setDoc(doc(db, 'adminApprovalRequests', serverResult.requestId), {
          requestId: serverResult.requestId,
          requesterUid: uid,
          tokenHash,
          adminId: cleanId,
          phoneNormalized: cleanPhone,
          phoneMasked: maskPhoneForStorage(cleanPhone),
          keyByAdminId,
          keyByPhone,
          status: 'pending',
          expiresAtMs: serverResult.expiresAt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        serverResult.approvalUrl = `${serverResult.approvalUrl}&req=${encodeURIComponent(
          serverResult.requestId
        )}`;
      } catch {
        // Express server copy is still valid
      }
    }
    return serverResult;
  }

  // Pure Serverless Mode (Vercel static deployment without Express /api/*)
  if (!isVerifiedAuth) {
    throw new Error(
      'ກະລຸນາຢືນຢັນຕົວຕົນດ້ວຍບັນຊີ Google ກ່ອນ ເພື່ອບັນທຶກຄຳຂໍອະນຸມັດ ແລະ ສົ່ງອີເມວຜ່ານ Gmail'
    );
  }

  const requestId = `req_${generateRandomHex(16)}`;
  const approvalToken = generateRandomTokenUrlSafe(32);
  const tokenHash = await sha256Hex(approvalToken);
  const now = Date.now();
  const expiresAt = now + ADMIN_APPROVAL_TTL_MS;

  await setDoc(doc(db, 'adminApprovalRequests', requestId), {
    requestId,
    requesterUid: uid,
    tokenHash,
    adminId: cleanId,
    phoneNormalized: cleanPhone,
    phoneMasked: maskPhoneForStorage(cleanPhone),
    keyByAdminId,
    keyByPhone,
    status: 'pending',
    expiresAtMs: expiresAt,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin.replace(/\/+$/, '')
      : '';
  const approvalUrl = `${origin}/?admin_approve=${encodeURIComponent(
    approvalToken
  )}&req=${encodeURIComponent(requestId)}`;

  return {
    requestId,
    approvalToken,
    approvalUrl,
    adminId: cleanId,
    phone: cleanPhone,
    ownerEmail: BOOTSTRAPPED_ADMIN_EMAIL,
    createdAt: now,
    expiresAt,
    storageMode: 'firestore',
  };
}

export async function previewAdminApprovalRequest(
  token: string,
  requestId?: string | null
): Promise<AdminApprovalPreview> {
  // 1) Try Express server first
  try {
    const res = await fetch(
      `/api/admin/approval-requests/preview?token=${encodeURIComponent(token)}`,
      {
        credentials: 'include',
        cache: 'no-store',
      }
    );
    if (!isApiEndpointUnavailable(res)) {
      const data = (await res.json().catch(() => ({}))) as AdminApprovalPreview;
      if (res.ok || data.status) {
        return data;
      }
    }
  } catch {
    // fall through to Firestore serverless lookup
  }

  // 2) Serverless Firestore lookup (for Vercel static hosting)
  if (!requestId) {
    return {
      valid: false,
      error: 'ລິ້ງຄຳຂໍອະນຸມັດນີ້ບໍ່ສົມບູນ ກະລຸນາສົ່ງຄຳຂໍອະນຸມັດໃໝ່ອີກຄັ້ງ',
    };
  }

  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    return {
      valid: true,
      requiresOwnerSignIn: true,
      requestId,
      ownerEmail: BOOTSTRAPPED_ADMIN_EMAIL,
    };
  }

  try {
    const snap = await getDoc(doc(db, 'adminApprovalRequests', requestId));
    if (!snap.exists()) {
      return {
        valid: false,
        error: 'ບໍ່ພົບຄຳຂໍອະນຸມັດນີ້ ຫຼື ຄຳຂໍໝົດອາຍຸແລ້ວ',
      };
    }
    const data = snap.data() as {
      requestId: string;
      tokenHash: string;
      adminId: string;
      phoneNormalized: string;
      status: 'pending' | 'approved' | 'rejected';
      expiresAtMs: number;
    };
    const expectedHash = await sha256Hex(token.trim());
    if (expectedHash !== data.tokenHash) {
      return {
        valid: false,
        error: 'ລະຫັດຢືນຢັນໃນລິ້ງບໍ່ຖືກຕ້ອງ ກະລຸນາສົ່ງຄຳຂໍໃໝ່',
      };
    }
    const isExpired = data.status === 'pending' && Date.now() > data.expiresAtMs;
    return {
      valid: data.status === 'pending' && !isExpired,
      requestId: data.requestId,
      status: isExpired ? 'expired' : data.status,
      adminId: data.adminId,
      phone: data.phoneNormalized,
      expiresAt: data.expiresAtMs,
      ownerEmail: BOOTSTRAPPED_ADMIN_EMAIL,
    };
  } catch {
    return {
      valid: true,
      requiresOwnerSignIn: true,
      requestId,
      ownerEmail: BOOTSTRAPPED_ADMIN_EMAIL,
    };
  }
}

export async function fetchAdminApprovalRequestStatus(
  requestId: string
): Promise<AdminApprovalStatusPoll> {
  try {
    const res = await fetch(
      `/api/admin/approval-requests/status/${encodeURIComponent(requestId)}`,
      {
        credentials: 'include',
        cache: 'no-store',
      }
    );
    if (!isApiEndpointUnavailable(res) && res.ok) {
      return (await res.json()) as AdminApprovalStatusPoll;
    }
  } catch {
    // fall through to Firestore
  }

  try {
    if (!auth.currentUser?.emailVerified) return { status: 'pending' };
    const snap = await getDoc(doc(db, 'adminApprovalRequests', requestId));
    if (!snap.exists()) return { status: 'not_found' };
    const data = snap.data() as {
      status: 'pending' | 'approved' | 'rejected';
      adminId?: string;
      phoneNormalized?: string;
      expiresAtMs?: number;
    };
    const isExpired =
      data.status === 'pending' &&
      typeof data.expiresAtMs === 'number' &&
      Date.now() > data.expiresAtMs;
    return {
      status: isExpired ? 'expired' : data.status,
      adminId: data.adminId,
      phone: data.phoneNormalized,
    };
  } catch {
    return { status: 'pending' };
  }
}

async function writeApprovedAdminKeysToFirestore(params: {
  requestId?: string | null;
  token: string;
  spreadsheetId?: string;
}): Promise<{ adminId: string; phone: string; approvedAt: number }> {
  const user = auth.currentUser;
  if (
    !user ||
    !user.emailVerified ||
    user.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL
  ) {
    throw new Error(
      `ສະເພາະອີເມວເຈົ້າຂອງເວັບໄຊ (${BOOTSTRAPPED_ADMIN_EMAIL}) ເທົ່ານັ້ນທີ່ສາມາດອະນຸມັດສິດແອັດມິນໄດ້`
    );
  }
  if (!params.requestId) {
    throw new Error('ບໍ່ພົບລະຫັດຄຳຂໍອະນຸມັດ (requestId)');
  }

  const reqRef = doc(db, 'adminApprovalRequests', params.requestId);
  const snap = await getDoc(reqRef);
  if (!snap.exists()) {
    throw new Error('ບໍ່ພົບຄຳຂໍອະນຸມັດນີ້ ຫຼື ລິ້ງໝົດອາຍຸແລ້ວ');
  }
  const data = snap.data() as {
    tokenHash: string;
    adminId: string;
    phoneNormalized: string;
    phoneMasked: string;
    keyByAdminId: string;
    keyByPhone: string;
    status: 'pending' | 'approved' | 'rejected';
    expiresAtMs: number;
  };

  const expectedHash = await sha256Hex(params.token.trim());
  if (expectedHash !== data.tokenHash) {
    throw new Error('ລະຫັດຢືນຢັນໃນລິ້ງບໍ່ຖືກຕ້ອງ');
  }
  if (data.status !== 'pending') {
    throw new Error(
      data.status === 'approved'
        ? 'ຄຳຂໍອະນຸມັດນີ້ໄດ້ຮັບການຢືນຢັນໄປແລ້ວ'
        : 'ຄຳຂໍອະນຸມັດນີ້ຖືກປະຕິເສດໄປແລ້ວ'
    );
  }
  if (Date.now() > data.expiresAtMs) {
    throw new Error('ລິ້ງຄຳຂໍອະນຸມັດໝົດອາຍຸແລ້ວ ກະລຸນາສົ່ງຄຳຂໍໃໝ່');
  }

  const now = Date.now();
  await updateDoc(reqRef, {
    status: 'approved',
    approvedByEmail: BOOTSTRAPPED_ADMIN_EMAIL,
    updatedAt: serverTimestamp(),
  });

  const baseKeyPayload = (keyHash: string) => ({
    keyHash,
    adminId: data.adminId,
    phoneMasked: data.phoneMasked || maskPhoneForStorage(data.phoneNormalized),
    approvedAtMs: now,
    ...(params.spreadsheetId ? { spreadsheetId: params.spreadsheetId } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await Promise.all([
    setDoc(doc(db, 'adminAccessKeys', data.keyByAdminId), baseKeyPayload(data.keyByAdminId)),
    setDoc(doc(db, 'adminAccessKeys', data.keyByPhone), baseKeyPayload(data.keyByPhone)),
  ]);

  return {
    adminId: data.adminId,
    phone: data.phoneNormalized,
    approvedAt: now,
  };
}

export async function approveAdminApprovalRequest(params: {
  token: string;
  requestId?: string | null;
  idToken: string;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
}): Promise<AdminSessionState & { approvedByEmail?: string; approvedAt?: number }> {
  let serverSession: (AdminSessionState & { approvedByEmail?: string; approvedAt?: number }) | null = null;

  // 1) Try Express server first
  try {
    const res = await fetch('/api/admin/approval-requests/approve', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(params),
    });
    if (!isApiEndpointUnavailable(res)) {
      const data = (await res.json().catch(() => ({}))) as AdminSessionState & {
        token?: string;
        approvedByEmail?: string;
        approvedAt?: number;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        throw new Error(data.error || 'ບໍ່ສາມາດອະນຸມັດຄຳຂໍແອັດມິນໄດ້');
      }
      if (typeof data.token === 'string' && data.token) {
        inMemoryAdminToken = data.token;
      }
      serverSession = {
        authenticated: true,
        adminId: data.adminId,
        phone: data.phone,
        expiresAt: data.expiresAt,
        approvedByEmail: data.approvedByEmail,
        approvedAt: data.approvedAt,
      };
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

  // 2) Also persist to Firestore (mandatory on Vercel, and keeps Vercel & AI Studio synced!)
  if (serverSession) {
    if (params.requestId) {
      writeApprovedAdminKeysToFirestore({
        requestId: params.requestId,
        token: params.token,
        spreadsheetId: params.spreadsheetId,
      }).catch(() => {
        // non-fatal mirror when Express already approved
      });
    }
    inMemoryCloudAdminSession = serverSession;
    return serverSession;
  }

  const cloudApproved = await writeApprovedAdminKeysToFirestore({
    requestId: params.requestId,
    token: params.token,
    spreadsheetId: params.spreadsheetId,
  });

  const session: AdminSessionState & { approvedByEmail?: string; approvedAt?: number } = {
    authenticated: true,
    adminId: cloudApproved.adminId,
    phone: cloudApproved.phone,
    expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
    approvedByEmail: BOOTSTRAPPED_ADMIN_EMAIL,
    approvedAt: cloudApproved.approvedAt,
  };
  inMemoryCloudAdminSession = session;
  return session;
}

export async function rejectAdminApprovalRequest(params: {
  token: string;
  requestId?: string | null;
  idToken: string;
}): Promise<void> {
  try {
    const res = await fetch('/api/admin/approval-requests/reject', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(params),
    });
    if (!isApiEndpointUnavailable(res)) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'ບໍ່ສາມາດປະຕິເສດຄຳຂໍໄດ້');
      }
      return;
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

  if (!params.requestId) {
    throw new Error('ບໍ່ພົບລະຫັດຄຳຂໍອະນຸມັດ');
  }
  const user = auth.currentUser;
  if (
    !user ||
    !user.emailVerified ||
    user.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL
  ) {
    throw new Error(
      `ສະເພາະອີເມວເຈົ້າຂອງເວັບໄຊ (${BOOTSTRAPPED_ADMIN_EMAIL}) ເທົ່ານັ້ນທີ່ສາມາດປະຕິເສດຄຳຂໍໄດ້`
    );
  }
  await updateDoc(doc(db, 'adminApprovalRequests', params.requestId), {
    status: 'rejected',
    approvedByEmail: BOOTSTRAPPED_ADMIN_EMAIL,
    updatedAt: serverTimestamp(),
  });
}

export async function recordAdminApprovalSheet(params: {
  spreadsheetId: string;
  spreadsheetUrl?: string;
}): Promise<void> {
  await fetch('/api/admin/approval-requests/record-sheet', {
    method: 'POST',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(params),
  }).catch(() => {
    // non-fatal metadata sync
  });
}

export async function claimInitialAdminAccount(params: {
  phone: string;
  password: string;
  adminId: string;
}): Promise<AdminSessionState> {
  const res = await fetch('/api/admin/claim', {
    method: 'POST',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(params),
  });
  if (isApiEndpointUnavailable(res)) {
    throw new Error(
      'ກະລຸນາໃຊ້ແຖບ “ຂໍອະນຸມັດຜ່ານອີເມວ” ເພື່ອຢືນຢັນສິດແອັດມິນຜ່ານອີເມວເຈົ້າຂອງເວັບກ່ອນເຂົ້າໃຊ້ງານ'
    );
  }
  const data = (await res.json().catch(() => ({}))) as AdminSessionState & {
    token?: string;
    error?: string;
  };
  if (!res.ok || !data.authenticated) {
    throw new Error(data.error || 'ບໍ່ສາມາດຕັ້ງຄ່າບັນຊີແອັດມິນໄດ້');
  }
  if (typeof data.token === 'string' && data.token) {
    inMemoryAdminToken = data.token;
  }
  return {
    authenticated: true,
    adminId: data.adminId,
    phone: data.phone,
    expiresAt: data.expiresAt,
  };
}

async function loginAdminViaFirestoreAccessKeys(params: {
  phone?: string;
  password: string;
  adminId?: string;
}): Promise<AdminSessionState | null> {
  const cleanPhone = params.phone ? normalizePhoneDigits(params.phone) : '';
  const cleanId = params.adminId ? cleanDisplayAdminId(params.adminId) : '';
  const cleanPass = normalizePasswordInput(params.password);
  if (!cleanPass || (!cleanPhone && !cleanId)) return null;

  try {
    const idSnap = cleanId
      ? await getDoc(
          doc(
            db,
            'adminAccessKeys',
            await deriveAdminAccessKeyHash('id', cleanId, cleanPass)
          )
        )
      : null;

    const phoneSnap = cleanPhone
      ? await getDoc(
          doc(
            db,
            'adminAccessKeys',
            await deriveAdminAccessKeyHash('phone', cleanPhone, cleanPass)
          )
        )
      : null;

    if (cleanId && cleanPhone) {
      if (!idSnap?.exists() || !phoneSnap?.exists()) return null;
      const idData = idSnap.data() as { adminId?: string; phoneMasked?: string };
      const phoneData = phoneSnap.data() as { adminId?: string; phoneMasked?: string };
      if (
        !idData.adminId ||
        !phoneData.adminId ||
        normalizeAdminId(idData.adminId) !== normalizeAdminId(phoneData.adminId)
      ) {
        return null;
      }
      const session: AdminSessionState = {
        authenticated: true,
        adminId: idData.adminId,
        phone: idData.phoneMasked || cleanPhone,
        expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
      };
      inMemoryCloudAdminSession = session;
      return session;
    }

    const matchedSnap = idSnap?.exists() ? idSnap : phoneSnap?.exists() ? phoneSnap : null;
    if (!matchedSnap) return null;
    const data = matchedSnap.data() as { adminId?: string; phoneMasked?: string };
    const session: AdminSessionState = {
      authenticated: true,
      adminId: data.adminId || cleanId || 'ADMIN',
      phone: data.phoneMasked || cleanPhone,
      expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
    };
    inMemoryCloudAdminSession = session;
    return session;
  } catch {
    return null;
  }
}

export async function loginAdminAccount(params: {
  phone?: string;
  password: string;
  adminId?: string;
}): Promise<AdminSessionState> {
  // 1) Try Express server first
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(params),
    });
    if (!isApiEndpointUnavailable(res)) {
      const data = (await res.json().catch(() => ({}))) as AdminSessionState & {
        token?: string;
        code?: string;
        error?: string;
      };
      if (res.ok && data.authenticated) {
        if (typeof data.token === 'string' && data.token) {
          inMemoryAdminToken = data.token;
        }
        const session: AdminSessionState = {
          authenticated: true,
          adminId: data.adminId,
          phone: data.phone,
          expiresAt: data.expiresAt,
        };
        inMemoryCloudAdminSession = session;
        return session;
      }
      // If Express rejected (e.g. account was approved via Vercel/Firestore), also check Firestore keys before failing
      const cloudSession = await loginAdminViaFirestoreAccessKeys(params);
      if (cloudSession) return cloudSession;

      const err = new Error(
        data.error ||
          'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ — ກະລຸນາກວດສອບເລກໄອດີ/ເບີໂທລະສັບ ແລະ ລະຫັດຜ່ານ ຫຼື ກົດ “ຂໍອະນຸມັດຜ່ານອີເມວ” ກ່ອນ'
      ) as Error & { code?: string };
      err.code = data.code;
      throw err;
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

  // 2) Serverless Firestore verification (Vercel static hosting)
  const cloudSession = await loginAdminViaFirestoreAccessKeys(params);
  if (cloudSession) return cloudSession;

  throw new Error(
    'ບໍ່ພົບສິດແອັດມິນທີ່ກົງກັນ — ຫາກຍັງບໍ່ໄດ້ອະນຸມັດ ກະລຸນາເລືອກແຖບ “ຂໍອະນຸມັດຜ່ານອີເມວ” ແລ້ວກົດຢືນຢັນໃນ Gmail ກ່ອນ'
  );
}

export async function loginAdminWithGoogle(
  idToken: string
): Promise<AdminSessionState> {
  try {
    const res = await fetch('/api/admin/login-google', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({ idToken }),
    });
    if (!isApiEndpointUnavailable(res)) {
      const data = (await res.json().catch(() => ({}))) as AdminSessionState & {
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        throw new Error(
          data.error || 'ບໍ່ສາມາດຢືນຢັນສິດແອັດມິນດ້ວຍບັນຊີ Google ໄດ້'
        );
      }
      if (typeof data.token === 'string' && data.token) {
        inMemoryAdminToken = data.token;
      }
      const session: AdminSessionState = {
        authenticated: true,
        adminId: data.adminId,
        phone: data.phone,
        expiresAt: data.expiresAt,
      };
      inMemoryCloudAdminSession = session;
      return session;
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

  // Serverless Firebase Auth verification (Vercel static hosting)
  const user = auth.currentUser;
  if (
    !user ||
    !user.emailVerified ||
    user.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL
  ) {
    throw new Error(
      `ບັນຊີ Google ນີ້ບໍ່ມີສິດແອັດມິນ ກະລຸນາເລືອກບັນຊີເຈົ້າຂອງເວັບ (${BOOTSTRAPPED_ADMIN_EMAIL})`
    );
  }
  const session: AdminSessionState = {
    authenticated: true,
    adminId: 'OWNER-ADMIN',
    phone: BOOTSTRAPPED_ADMIN_EMAIL,
    expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
  };
  inMemoryCloudAdminSession = session;
  return session;
}

export async function resetAdminCredentialsWithGoogle(params: {
  idToken: string;
  phone: string;
  password: string;
  adminId: string;
}): Promise<AdminSessionState> {
  const res = await fetch('/api/admin/reset-credentials', {
    method: 'POST',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(params),
  });
  if (isApiEndpointUnavailable(res)) {
    throw new Error('ກະລຸນາໃຊ້ແຖບ “ຂໍອະນຸມັດຜ່ານອີເມວ” ເພື່ອຕັ້ງຄ່າສິດແອັດມິນ');
  }
  const data = (await res.json().catch(() => ({}))) as AdminSessionState & {
    token?: string;
    error?: string;
  };
  if (!res.ok || !data.authenticated) {
    throw new Error(data.error || 'ບໍ່ສາມາດຕັ້ງຄ່າຂໍ້ມູນແອັດມິນໃໝ່ໄດ້');
  }
  if (typeof data.token === 'string' && data.token) {
    inMemoryAdminToken = data.token;
  }
  return {
    authenticated: true,
    adminId: data.adminId,
    phone: data.phone,
    expiresAt: data.expiresAt,
  };
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  try {
    const res = await fetch('/api/admin/verify-password', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({ password }),
    });
    if (!isApiEndpointUnavailable(res)) {
      const data = (await res.json().catch(() => ({}))) as {
        verified?: boolean;
        error?: string;
      };
      if (res.ok && data.verified) return true;
    }
  } catch {
    // fallback to Firestore access key verification below
  }

  if (inMemoryCloudAdminSession?.adminId) {
    const matched = await loginAdminViaFirestoreAccessKeys({
      adminId: inMemoryCloudAdminSession.adminId,
      password,
    });
    if (matched) return true;
  }
  throw new Error('ລະຫັດຜ່ານແອັດມິນບໍ່ຖືກຕ້ອງ');
}

const LOCAL_ADMIN_ACCOUNTS_KEY = 'minishop_simple_admin_accounts_v1';
const LOCAL_ADMIN_SESSION_KEY = 'minishop_simple_admin_session_v1';

interface LocalAdminAccountRecord {
  adminId: string;
  phoneNormalized: string;
  displayName: string;
  passwordHash: string;
  createdAt: number;
}

function readLocalAdminAccounts(): LocalAdminAccountRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_ADMIN_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalAdminAccountRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalAdminAccounts(list: LocalAdminAccountRecord[]): void {
  try {
    localStorage.setItem(LOCAL_ADMIN_ACCOUNTS_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    // ignore storage errors
  }
}

export function readPersistedSimpleAdminSession(): AdminSessionState | null {
  try {
    const raw = localStorage.getItem(LOCAL_ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminSessionState;
    if (
      parsed.authenticated &&
      (!parsed.expiresAt || Date.now() < parsed.expiresAt)
    ) {
      return parsed;
    }
    localStorage.removeItem(LOCAL_ADMIN_SESSION_KEY);
    return null;
  } catch {
    return null;
  }
}

function persistSimpleAdminSession(session: AdminSessionState | null): void {
  try {
    if (!session || !session.authenticated) {
      localStorage.removeItem(LOCAL_ADMIN_SESSION_KEY);
      return;
    }
    localStorage.setItem(LOCAL_ADMIN_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

export async function registerAdminByPhone(params: {
  phone: string;
  password: string;
  displayName?: string;
}): Promise<AdminSessionState> {
  const cleanPhone = normalizePhoneDigits(params.phone);
  const cleanPass = normalizePasswordInput(params.password);
  const cleanName = (params.displayName || '').trim() || 'ແອັດມິນ Mini Shop';

  if (cleanPhone.length < 8) {
    throw new Error('ກະລຸນາປ້ອນເບີໂທລະສັບຢ່າງໜ້ອຍ 8 ຫຼັກ');
  }
  if (cleanPass.length < 4) {
    throw new Error('ກະລຸນາຕັ້ງລະຫັດຜ່ານຢ່າງໜ້ອຍ 4 ຕົວອັກສອນ');
  }

  const passwordHash = await deriveAdminAccessKeyHash('phone', cleanPhone, cleanPass);

  // 1) Try Express backend first
  try {
    const res = await fetch('/api/admin/register', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({
        phone: cleanPhone,
        password: cleanPass,
        displayName: cleanName,
      }),
    });
    if (!isApiEndpointUnavailable(res)) {
      const data = (await res.json().catch(() => ({}))) as AdminSessionState & {
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        throw new Error(data.error || 'ບໍ່ສາມາດສະໝັກບັນຊີແອັດມິນໄດ້');
      }
      if (typeof data.token === 'string' && data.token) {
        inMemoryAdminToken = data.token;
      }
      const session: AdminSessionState = {
        authenticated: true,
        adminId: data.adminId || `ADM-${Date.now().toString().slice(-5)}`,
        phone: data.phone || cleanPhone,
        displayName: data.displayName || cleanName,
        expiresAt: data.expiresAt || Date.now() + ADMIN_SESSION_TTL_MS,
      };
      inMemoryCloudAdminSession = session;
      persistSimpleAdminSession(session);

      // Mirror hashed credential locally for seamless offline/static access
      const localList = readLocalAdminAccounts().filter(
        (a) => a.phoneNormalized !== cleanPhone
      );
      saveLocalAdminAccounts([
        {
          adminId: session.adminId!,
          phoneNormalized: cleanPhone,
          displayName: session.displayName!,
          passwordHash,
          createdAt: Date.now(),
        },
        ...localList,
      ]);
      return session;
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

  // 2) Local/Static deployment mode (PBKDF2 hashed)
  const localList = readLocalAdminAccounts();
  if (localList.some((a) => a.phoneNormalized === cleanPhone)) {
    throw new Error('ເບີໂທລະສັບນີ້ລົງທະບຽນບັນຊີແອັດມິນແລ້ວ ກະລຸນາເຂົ້າສູ່ລະບົບ');
  }
  const adminId = `ADM-${Date.now().toString().slice(-4)}${Math.floor(
    100 + Math.random() * 900
  )}`;
  saveLocalAdminAccounts([
    {
      adminId,
      phoneNormalized: cleanPhone,
      displayName: cleanName,
      passwordHash,
      createdAt: Date.now(),
    },
    ...localList,
  ]);
  const session: AdminSessionState = {
    authenticated: true,
    adminId,
    phone: cleanPhone,
    displayName: cleanName,
    expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
  };
  inMemoryCloudAdminSession = session;
  persistSimpleAdminSession(session);
  return session;
}

export async function loginAdminByPhone(params: {
  phone: string;
  password: string;
}): Promise<AdminSessionState> {
  const cleanPhone = normalizePhoneDigits(params.phone);
  const cleanPass = normalizePasswordInput(params.password);

  if (cleanPhone.length < 8 || !cleanPass) {
    throw new Error('ກະລຸນາປ້ອນເບີໂທລະສັບ ແລະ ລະຫັດຜ່ານໃຫ້ຄົບຖ້ວນ');
  }

  // 1) Try Express backend first
  try {
    const res = await fetch('/api/admin/login-phone', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({
        phone: cleanPhone,
        password: cleanPass,
      }),
    });
    if (!isApiEndpointUnavailable(res)) {
      const data = (await res.json().catch(() => ({}))) as AdminSessionState & {
        token?: string;
        error?: string;
      };
      if (res.ok && data.authenticated) {
        if (typeof data.token === 'string' && data.token) {
          inMemoryAdminToken = data.token;
        }
        const session: AdminSessionState = {
          authenticated: true,
          adminId: data.adminId,
          phone: data.phone || cleanPhone,
          displayName: data.displayName || 'ແອັດມິນ',
          expiresAt: data.expiresAt || Date.now() + ADMIN_SESSION_TTL_MS,
        };
        inMemoryCloudAdminSession = session;
        persistSimpleAdminSession(session);
        return session;
      }
      // Before throwing, check local PBKDF2 record if registered while offline
      const candidateHash = await deriveAdminAccessKeyHash(
        'phone',
        cleanPhone,
        cleanPass
      );
      const localMatch = readLocalAdminAccounts().find(
        (a) =>
          a.phoneNormalized === cleanPhone && a.passwordHash === candidateHash
      );
      if (localMatch) {
        const session: AdminSessionState = {
          authenticated: true,
          adminId: localMatch.adminId,
          phone: localMatch.phoneNormalized,
          displayName: localMatch.displayName,
          expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
        };
        inMemoryCloudAdminSession = session;
        persistSimpleAdminSession(session);
        return session;
      }
      throw new Error(
        data.error ||
          'ເບີໂທລະສັບ ຫຼື ລະຫັດຜ່ານແອັດມິນບໍ່ຖືກຕ້ອງ ກະລຸນາກວດສອບ ຫຼື ສະໝັກບັນຊີໃໝ່'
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

  // 2) Local/Static fallback (PBKDF2 hashed)
  const candidateHash = await deriveAdminAccessKeyHash(
    'phone',
    cleanPhone,
    cleanPass
  );
  const localMatch = readLocalAdminAccounts().find(
    (a) => a.phoneNormalized === cleanPhone && a.passwordHash === candidateHash
  );
  if (localMatch) {
    const session: AdminSessionState = {
      authenticated: true,
      adminId: localMatch.adminId,
      phone: localMatch.phoneNormalized,
      displayName: localMatch.displayName,
      expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
    };
    inMemoryCloudAdminSession = session;
    persistSimpleAdminSession(session);
    return session;
  }

  throw new Error(
    'ບໍ່ພົບບັນຊີແອັດມິນທີ່ກົງກັນ ກະລຸນາກວດສອບເບີໂທ/ລະຫັດຜ່ານ ຫຼື ກົດແຖບ "ສະໝັກບັນຊີແອັດມິນ" ເພື່ອສ້າງບັນຊີໃໝ່'
  );
}

export async function logoutAdminAccount(): Promise<void> {
  const headers = getAdminAuthHeaders(false);
  inMemoryAdminToken = null;
  inMemoryCloudAdminSession = null;
  persistSimpleAdminSession(null);
  await fetch('/api/admin/logout', {
    method: 'POST',
    credentials: 'include',
    headers,
  }).catch(() => {
    // ignore network errors on logout
  });
}
