import {
  AppLanguage,
  OrderRecord,
  StoreChatMessage,
  SupportChatFeedback,
  SupportChatSession,
} from '../types/shop';
import { compressImageFileToDataUrl } from '../utils/safeImage';

export const SUPPORT_CHAT_STORAGE_KEY = 'minishop_support_sessions_v1';
export const SUPPORT_CHAT_UPDATED_EVENT = 'minishop-support-chat-updated';
export const MAX_CHAT_FILE_BYTES = 100 * 1024 * 1024; // 100 MB

export function formatChatClock(): string {
  return new Date().toLocaleTimeString('lo-LA', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function readSupportSessions(): SupportChatSession[] {
  try {
    const raw = localStorage.getItem(SUPPORT_CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SupportChatSession[];
  } catch {
    return [];
  }
}

export function saveSupportSessions(sessions: SupportChatSession[]): void {
  const capped = sessions
    .slice()
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 80);
  try {
    localStorage.setItem(SUPPORT_CHAT_STORAGE_KEY, JSON.stringify(capped));
  } catch {
    // Trim oldest attachment payloads if storage quota is tight
    const trimmed = capped.slice(0, 40).map((s) => ({
      ...s,
      messages: s.messages.slice(-40),
    }));
    try {
      localStorage.setItem(SUPPORT_CHAT_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore quota error
    }
  }
  window.dispatchEvent(new CustomEvent(SUPPORT_CHAT_UPDATED_EVENT));
}

export async function syncSessionToServer(session: SupportChatSession): Promise<void> {
  try {
    await fetch('/api/support-chat/sessions', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ session }),
    });
  } catch {
    // Graceful localStorage fallback when static/offline
  }
}

export async function fetchSessionsFromServer(): Promise<SupportChatSession[]> {
  try {
    const res = await fetch('/api/support-chat/sessions', {
      credentials: 'include',
      cache: 'no-store',
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !ct.includes('application/json')) {
      return readSupportSessions();
    }
    const data = (await res.json()) as { sessions?: SupportChatSession[] };
    if (!Array.isArray(data.sessions)) return readSupportSessions();

    // Merge server sessions with local sessions by updatedAt (keep newest)
    const localList = readSupportSessions();
    const map = new Map<string, SupportChatSession>();
    for (const s of localList) {
      map.set(s.sessionId, s);
    }
    for (const s of data.sessions) {
      const existing = map.get(s.sessionId);
      if (
        !existing ||
        (s.updatedAt || 0) >= (existing.updatedAt || 0) ||
        s.messages.length > existing.messages.length
      ) {
        map.set(s.sessionId, s);
      }
    }
    const merged = Array.from(map.values()).sort(
      (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
    );
    saveSupportSessions(merged);
    return merged;
  } catch {
    return readSupportSessions();
  }
}

export function upsertSupportSession(
  session: SupportChatSession
): SupportChatSession[] {
  const current = readSupportSessions();
  const next = [
    session,
    ...current.filter((item) => item.sessionId !== session.sessionId),
  ];
  saveSupportSessions(next);
  void syncSessionToServer(session);
  return next;
}

export function getOrCreateSupportSession(params: {
  channel: 'support' | 'store';
  customerId: string;
  customerName: string;
  customerPhone: string;
  storeId?: string;
  storeName?: string;
  forceNew?: boolean;
}): SupportChatSession {
  const all = readSupportSessions();
  if (!params.forceNew) {
    const existing = all.find(
      (s) =>
        s.channel === params.channel &&
        s.customerId === params.customerId &&
        s.status !== 'closed' &&
        (params.channel === 'support' || s.storeId === params.storeId)
    );
    if (existing) return existing;
  }

  const now = Date.now();
  const sessionId =
    params.channel === 'store'
      ? `store-${params.storeId || 'shop'}-${params.customerId}-${now}`
      : `sup-${params.customerId}-${now}`;

  const welcomeMsg: StoreChatMessage =
    params.channel === 'support'
      ? {
          id: `msg-${now}-welcome`,
          sender: 'store',
          senderRole: 'ai',
          channel: 'support',
          sessionId,
          text: 'ສະບາຍດີ ຍິນດີຕ້ອນຮັບສູ່ສູນບໍລິການລູກຄ້າ Mini Shop ກະລຸນາເລືອກຫົວຂໍ້ທີ່ຕ້ອງການສອບຖາມ ຫຼື ພິມຂໍ້ຄວາມຫາພວກເຮົາໄດ້ເລີຍ',
          timeLabel: formatChatClock(),
          timestamp: now,
          customerId: params.customerId,
          customerName: params.customerName,
          customerPhone: params.customerPhone,
          storeName: 'ແອັດມິນ',
        }
      : {
          id: `msg-${now}-store-welcome`,
          sender: 'store',
          senderRole: 'store',
          channel: 'store',
          sessionId,
          storeId: params.storeId,
          text: `ສະບາຍດີ ຍິນດີຕ້ອນຮັບສູ່ຮ້ານ ${params.storeName || 'Mini Shop'} ມີຂໍ້ສົງໄສກ່ຽວກັບສິນຄ້າ ຂະໜາດ ສີ ຫຼື ການຈັດສົ່ງ ສາມາດສອບຖາມໄດ້ເລີຍ`,
          timeLabel: formatChatClock(),
          timestamp: now,
          customerId: params.customerId,
          customerName: params.customerName,
          customerPhone: params.customerPhone,
          storeName: params.storeName || 'Mini Shop',
        };

  const created: SupportChatSession = {
    sessionId,
    channel: params.channel,
    storeId: params.storeId,
    storeName: params.channel === 'store' ? params.storeName : 'ແອັດມິນ',
    customerId: params.customerId,
    customerName: params.customerName,
    customerPhone: params.customerPhone,
    status: 'ai',
    unreadByAdmin: 0,
    messages: [welcomeMsg],
    createdAt: now,
    updatedAt: now,
  };

  upsertSupportSession(created);
  return created;
}

export function appendMessageToSession(
  sessionId: string,
  message: StoreChatMessage,
  overrides?: Partial<SupportChatSession>
): SupportChatSession | null {
  const all = readSupportSessions();
  const target = all.find((s) => s.sessionId === sessionId);
  if (!target) return null;

  const isFromCustomer = message.sender === 'customer';
  const updated: SupportChatSession = {
    ...target,
    ...overrides,
    messages: [...target.messages, message],
    unreadByAdmin: isFromCustomer
      ? (target.unreadByAdmin || 0) + 1
      : overrides?.unreadByAdmin ?? target.unreadByAdmin ?? 0,
    updatedAt: Date.now(),
  };

  upsertSupportSession(updated);
  return updated;
}

export function requestHumanAgent(sessionId: string): SupportChatSession | null {
  const all = readSupportSessions();
  const target = all.find((s) => s.sessionId === sessionId);
  if (!target) return null;

  const now = Date.now();
  const noticeMsg: StoreChatMessage = {
    id: `msg-${now}-wait-agent`,
    sender: 'store',
    senderRole: 'ai',
    channel: target.channel,
    sessionId,
    text: 'ຕອນນີ້ລະບົບຂອງພວກເຮົາກຳລັງຕິດຕໍ່ ຫຼື ລໍຖ້າພະນັກງານມາຕອບກັບ ກະລຸນາລໍຖ້າຈັກຄາວ',
    timeLabel: formatChatClock(),
    timestamp: now,
    customerId: target.customerId,
    customerName: target.customerName,
    customerPhone: target.customerPhone,
    storeName: 'ແອັດມິນ',
  };

  const updated: SupportChatSession = {
    ...target,
    status: 'waiting_agent',
    unreadByAdmin: (target.unreadByAdmin || 0) + 1,
    messages: [...target.messages, noticeMsg],
    updatedAt: now,
  };
  upsertSupportSession(updated);
  return updated;
}

export function adminAcceptChat(
  sessionId: string,
  adminProfileName: string
): SupportChatSession | null {
  const all = readSupportSessions();
  const target = all.find((s) => s.sessionId === sessionId);
  if (!target) return null;

  const cleanName = adminProfileName.trim() || 'ແອັດມິນ';
  const now = Date.now();
  const joinMsg: StoreChatMessage = {
    id: `msg-${now}-agent-join`,
    sender: 'store',
    senderRole: 'system',
    channel: target.channel,
    sessionId,
    text: `ພະນັກງານ ${cleanName} ຢືນຢັນຮັບແຊັດ ແລະ ເຂົ້າຮ່ວມສົນທະນາກັບທ່ານແລ້ວ`,
    timeLabel: formatChatClock(),
    timestamp: now,
    customerId: target.customerId,
    customerName: target.customerName,
    customerPhone: target.customerPhone,
    storeName: target.channel === 'store' ? target.storeName : 'ແອັດມິນ',
    adminProfileName: cleanName,
  };

  const updated: SupportChatSession = {
    ...target,
    status: 'agent_active',
    assignedAdminName: cleanName,
    unreadByAdmin: 0,
    messages: [...target.messages, joinMsg],
    updatedAt: now,
  };
  upsertSupportSession(updated);
  return updated;
}

export function adminCloseChat(
  sessionId: string,
  closedByName?: string
): SupportChatSession | null {
  const all = readSupportSessions();
  const target = all.find((s) => s.sessionId === sessionId);
  if (!target) return null;

  const now = Date.now();
  const closeMsg: StoreChatMessage = {
    id: `msg-${now}-closed`,
    sender: 'store',
    senderRole: 'system',
    channel: target.channel,
    sessionId,
    text: closedByName
      ? `ພະນັກງານ ${closedByName} ໄດ້ປິດການສົນທະນານີ້ແລ້ວ ຂອບໃຈທີ່ໃຊ້ບໍລິການ Mini Shop`
      : 'ການສົນທະນານີ້ຖືກປິດແລ້ວ ຂອບໃຈທີ່ໃຊ້ບໍລິການ Mini Shop',
    timeLabel: formatChatClock(),
    timestamp: now,
    customerId: target.customerId,
    customerName: target.customerName,
    customerPhone: target.customerPhone,
    storeName: target.channel === 'store' ? target.storeName : 'ແອັດມິນ',
  };

  const updated: SupportChatSession = {
    ...target,
    status: 'closed',
    unreadByAdmin: 0,
    messages: [...target.messages, closeMsg],
    updatedAt: now,
  };
  upsertSupportSession(updated);
  return updated;
}

export function submitChatFeedback(
  sessionId: string,
  feedback: SupportChatFeedback
): SupportChatSession | null {
  const all = readSupportSessions();
  const target = all.find((s) => s.sessionId === sessionId);
  if (!target) return null;

  const updated: SupportChatSession = {
    ...target,
    status: 'closed',
    feedback,
    updatedAt: Date.now(),
  };
  upsertSupportSession(updated);
  return updated;
}

export function markSessionReadByAdmin(sessionId: string): void {
  const all = readSupportSessions();
  const idx = all.findIndex((s) => s.sessionId === sessionId);
  if (idx === -1 || !all[idx].unreadByAdmin) return;
  const updated = { ...all[idx], unreadByAdmin: 0 };
  const next = [...all];
  next[idx] = updated;
  saveSupportSessions(next);
  void syncSessionToServer(updated);
}

export async function prepareChatAttachment(file: File): Promise<{
  attachmentUrl: string;
  attachmentName: string;
  attachmentType: 'image' | 'file';
  attachmentSizeBytes: number;
}> {
  if (file.size > MAX_CHAT_FILE_BYTES) {
    throw new Error('ຂະໜາດໄຟລ໌ເກີນກຳນົດ (ຮອງຮັບສູງສຸດບໍ່ເກີນ 100 MB)');
  }

  const isImage = file.type.startsWith('image/');
  if (isImage) {
    const dataUrl = await compressImageFileToDataUrl(file, 960, 0.82);
    return {
      attachmentUrl: dataUrl,
      attachmentName: file.name,
      attachmentType: 'image',
      attachmentSizeBytes: file.size,
    };
  }

  // For non-image files up to 100 MB: use object URL for large files (>1.5MB) so localStorage doesn't blow up,
  // and base64 Data URL for smaller files.
  if (file.size <= 1.5 * 1024 * 1024) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('ບໍ່ສາມາດອ່ານໄຟລ໌ທີ່ເລືອກໄດ້'));
      reader.readAsDataURL(file);
    });
    return {
      attachmentUrl: dataUrl,
      attachmentName: file.name,
      attachmentType: 'file',
      attachmentSizeBytes: file.size,
    };
  }

  const blobUrl = URL.createObjectURL(file);
  return {
    attachmentUrl: blobUrl,
    attachmentName: file.name,
    attachmentType: 'file',
    attachmentSizeBytes: file.size,
  };
}

export async function askSupportAiReply(params: {
  message: string;
  language: AppLanguage;
  customerName?: string;
  recentOrders?: OrderRecord[];
}): Promise<string> {
  try {
    const res = await fetch('/api/support-chat/ai-reply', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        message: params.message,
        language: params.language,
        customerName: params.customerName || 'ລູກຄ້າ',
        recentOrders: (params.recentOrders || []).slice(0, 5).map((o) => ({
          orderId: o.orderId,
          total: o.total,
          paymentStatus: o.paymentStatus,
          trackingStatus: o.trackingStatus,
          itemsSummary: o.itemsSummary,
        })),
      }),
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && ct.includes('application/json')) {
      const data = (await res.json()) as { reply?: string };
      if (typeof data.reply === 'string' && data.reply.trim()) {
        return data.reply.trim();
      }
    }
  } catch {
    // Fallback below if server unavailable
  }

  const lower = params.message.toLowerCase();
  if (
    lower.includes('ສົ່ງ') ||
    lower.includes('ຂົນສົ່ງ') ||
    lower.includes('ຈັດສົ່ງ') ||
    lower.includes('ส่ง') ||
    lower.includes('ขนส่ง')
  ) {
    return 'ທາງຮ້ານຈັດສົ່ງຜ່ານຂົນສົ່ງ HAL ແລະ ອານຸສິດ ໂດຍສາມາດຕິດຕາມສະຖານະຄຳສັ່ງຊື້ໄດ້ທີ່ໜ້າກະຕ່າສິນຄ້າ > ແທັບກຳລັງຈັດສົ່ງ ຫາກຕ້ອງການຕິດຕໍ່ພະນັກງານ ກົດເລືອກຫົວຂໍ້ "ຂ້ອຍຕ້ອງການຕິດຕໍ່ກັບພະນັກງານບໍລິການ" ໄດ້ເລີຍ';
  }
  if (
    lower.includes('ຈ່າຍ') ||
    lower.includes('ໂອນ') ||
    lower.includes('ຊຳລະ') ||
    lower.includes('จ่าย') ||
    lower.includes('โอน') ||
    lower.includes('qr')
  ) {
    return 'ລູກຄ້າສາມາດຊຳລະເງິນຜ່ານ QR Code ຫຼື ໂອນເຂົ້າບັນຊີທາງການຂອງທາງຮ້ານ (PHONETHIP KHAMMAVONG MR ເລກບັນຊີ 0191213197000) ແລະ ແນບສະລິບໃນໜ້າຊຳລະເງິນໄດ້ເລີຍ';
  }
  if (
    lower.includes('ສ່ວນຫຼຸດ') ||
    lower.includes('ຄູປອງ') ||
    lower.includes('ບັດ') ||
    lower.includes('ส่วนลด') ||
    lower.includes('คูปอง')
  ) {
    return 'ລູກຄ້າສາມາດຮັບລະຫັດບັດສ່ວນຫຼຸດຮູບແບບ #minishopXXXXXXX ໄດ້ທີ່ເມນູ "ບັດສ່ວນຫຼຸດ" ແລະ ເລືອກໃຊ້ໄດ້ທັນທີໃນໜ້າຊຳລະເງິນ';
  }
  return 'ຂອບໃຈທີ່ສອບຖາມ ລະບົບ AI ຮັບຊາບຂໍ້ຄວາມຂອງທ່ານແລ້ວ ຫາກຕ້ອງການກວດສອບຄຳສັ່ງຊື້ ແຈ້ງບັນຫາສິນຄ້າ/ການຊຳລະເງິນ ຫຼື ລົມກັບພະນັກງານໂດຍກົງ ສາມາດກົດເລືອກຫົວຂໍ້ດ່ວນດ້ານເທິງໄດ້ເລີຍ';
}
