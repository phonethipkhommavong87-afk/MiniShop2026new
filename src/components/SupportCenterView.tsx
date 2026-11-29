import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FileText,
  ImagePlus,
  Loader2,
  LogOut,
  Package,
  Paperclip,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  OrderRecord,
  StoreChatMessage,
  SupportChatSession,
} from '../types/shop';
import { PageNavBar } from './PageNavBar';
import {
  adminCloseChat,
  appendMessageToSession,
  askSupportAiReply,
  fetchSessionsFromServer,
  formatChatClock,
  formatFileSize,
  getOrCreateSupportSession,
  prepareChatAttachment,
  readSupportSessions,
  requestHumanAgent,
  submitChatFeedback,
  SUPPORT_CHAT_UPDATED_EVENT,
} from '../services/supportChatService';
import { useCurrency } from '../context/CurrencyContext';

interface SupportCenterViewProps {
  language: AppLanguage;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  orders: OrderRecord[];
  onBack: () => void;
  onGoHome: () => void;
  onStoreChatReply?: (replyText: Record<AppLanguage, string>) => void;
}

type SupportFlowStep =
  | 'idle'
  | 'product_order_id'
  | 'payment_sub_options'
  | 'payment_upload_slip'
  | 'not_received_order_id'
  | 'damaged_item_evidence';

const ADMIN_AVATAR_URL = '/assets/aistudio/images__2__27efdbd2.jpg';

const QUICK_TOPICS = [
  { id: 'product', label: 'ฉันต้องการแจ้งปัญหาเกี่ยวกับสินค้า' },
  { id: 'payment', label: 'ฉันต้องการแจ้งปัญหาเกี่ยวกับการชำระเงิน' },
  { id: 'not_received', label: 'ฉันต้องการแจ้งปัญหาเกี่ยวกับการไม่ได้รับสินค้า' },
  { id: 'damaged', label: 'ฉันต้องการแจ้งปัญหาเกี่ยวกับสินค้าเสียหาย' },
  { id: 'agent', label: 'ฉันต้องการติดต่อกับพนักงานบริการ' },
] as const;

const PAYMENT_SUB_OPTIONS = [
  { id: 'failed', label: 'ชำระเงินไม่สำเร็จ' },
  { id: 'unapproved', label: 'ชำระสำเร็จแล้วแต่ยังไม่ได้รับการอนุมัติยอด' },
  { id: 'cannot_pay', label: 'ไม่สามารถชำระเงินได้' },
  { id: 'refund', label: 'ต้องการเงินคืน' },
] as const;

export const SupportCenterView: React.FC<SupportCenterViewProps> = ({
  language,
  customerId,
  customerName,
  customerPhone,
  orders,
  onBack,
  onGoHome,
  onStoreChatReply,
}) => {
  const { formatPrice } = useCurrency();
  const resolvedCustomerId = customerId || 'GUEST-USER';
  const resolvedCustomerName = customerName || 'ลูกค้า Mini Shop';
  const resolvedCustomerPhone = customerPhone || '-';

  const [session, setSession] = useState<SupportChatSession>(() =>
    getOrCreateSupportSession({
      channel: 'support',
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
    })
  );

  const [flowStep, setFlowStep] = useState<SupportFlowStep>('idle');
  const [inputText, setInputText] = useState('');
  const [orderIdInput, setOrderIdInput] = useState('');
  const [damageComment, setDamageComment] = useState('');
  const [pendingEvidence, setPendingEvidence] = useState<{
    attachmentUrl: string;
    attachmentName: string;
    attachmentType: 'image' | 'file';
    attachmentSizeBytes: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isAiThinking, setIsAiThinking] = useState(false);

  // Close confirmation & rating modal
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const prevStatusRef = useRef<SupportChatSession['status']>(session.status);

  // Sync live updates (when Admin accepts, replies, or closes chat)
  useEffect(() => {
    const syncLocal = () => {
      const latest = readSupportSessions().find(
        (s) => s.sessionId === session.sessionId
      );
      if (latest) {
        setSession(latest);
      }
    };
    window.addEventListener(SUPPORT_CHAT_UPDATED_EVENT, syncLocal);
    window.addEventListener('storage', syncLocal);

    const pollTimer = window.setInterval(() => {
      void fetchSessionsFromServer().then((list) => {
        const latest = list.find((s) => s.sessionId === session.sessionId);
        if (latest) setSession(latest);
      });
    }, 3500);

    return () => {
      window.removeEventListener(SUPPORT_CHAT_UPDATED_EVENT, syncLocal);
      window.removeEventListener('storage', syncLocal);
      window.clearInterval(pollTimer);
    };
  }, [session.sessionId]);

  // If Admin closes the chat remotely, immediately open Rating Modal & lock chat
  useEffect(() => {
    if (
      prevStatusRef.current !== 'closed' &&
      session.status === 'closed' &&
      !session.feedback
    ) {
      setShowRatingModal(true);
      setRatingSubmitted(false);
    }
    prevStatusRef.current = session.status;
  }, [session.status, session.feedback]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session.messages.length, flowStep, isAiThinking]);

  const isLocked = session.status === 'closed';
  const isAiPaused =
    session.status === 'waiting_agent' || session.status === 'agent_active';

  const pushMessage = (
    msg: Omit<StoreChatMessage, 'id' | 'timeLabel' | 'timestamp' | 'channel' | 'sessionId'>,
    overrides?: Partial<SupportChatSession>
  ) => {
    const now = Date.now();
    const fullMsg: StoreChatMessage = {
      ...msg,
      id: `supmsg-${now}-${Math.random().toString(36).slice(2, 6)}`,
      channel: 'support',
      sessionId: session.sessionId,
      timeLabel: formatChatClock(),
      timestamp: now,
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
      storeName: msg.sender === 'store' ? msg.storeName || 'แอดมิน' : undefined,
    };
    const updated = appendMessageToSession(session.sessionId, fullMsg, overrides);
    if (updated) {
      setSession(updated);
    }
    if (msg.sender === 'store' && msg.text) {
      onStoreChatReply?.({
        th: msg.text,
        lo: msg.text,
        en: msg.text,
        zh: msg.text,
      });
    }
  };

  const handleSelectTopic = (topicId: (typeof QUICK_TOPICS)[number]['id']) => {
    if (isLocked) return;
    const topic = QUICK_TOPICS.find((item) => item.id === topicId);
    if (!topic) return;

    setUploadError(null);
    setPendingEvidence(null);
    setOrderIdInput('');
    setDamageComment('');

    pushMessage({
      sender: 'customer',
      senderRole: 'customer',
      text: topic.label,
    });

    if (topicId === 'agent') {
      setFlowStep('idle');
      const updated = requestHumanAgent(session.sessionId);
      if (updated) setSession(updated);
      return;
    }

    // If waiting/talking to human agent, do NOT run AI auto-replies
    if (isAiPaused) return;

    if (topicId === 'product') {
      setFlowStep('product_order_id');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'กรุณากรอกเลขคำสั่งซื้อ (Order ID) ของสินค้าที่พบปัญหา แล้วกดยืนยันเพื่อให้ระบบแสดงรายละเอียดคำสั่งซื้อครับ',
      });
      return;
    }

    if (topicId === 'payment') {
      setFlowStep('payment_sub_options');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'กรุณาเลือกหัวข้อย่อยเกี่ยวกับปัญหาการชำระเงินด้านล่างครับ',
      });
      return;
    }

    if (topicId === 'not_received') {
      setFlowStep('not_received_order_id');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'กรุณากรอกเลขคำสั่งซื้อ (Order ID) ที่ยังไม่ได้รับสินค้า แล้วกดยืนยันครับ',
      });
      return;
    }

    if (topicId === 'damaged') {
      setFlowStep('damaged_item_evidence');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'กรุณาแนบหลักฐานสินค้าที่เสียหาย สามารถแนบรูปได้ด้วย',
      });
    }
  };

  const handleSelectPaymentSubOption = (
    subId: (typeof PAYMENT_SUB_OPTIONS)[number]['id']
  ) => {
    if (isLocked) return;
    const item = PAYMENT_SUB_OPTIONS.find((s) => s.id === subId);
    if (!item) return;

    pushMessage({
      sender: 'customer',
      senderRole: 'customer',
      text: item.label,
    });

    if (isAiPaused) return;

    if (subId === 'failed') {
      setFlowStep('idle');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'รบกวนลูกค้ากดคำสั่งซื้อใหม่แล้วก็ชำระมาอีกครั้ง',
      });
    } else if (subId === 'unapproved') {
      setFlowStep('payment_upload_slip');
      setPendingEvidence(null);
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'รบกวนกรุณาอัปโหลดหลักฐานสลิปการจ่ายเงินในแชตนี้',
      });
    } else if (subId === 'cannot_pay') {
      setFlowStep('idle');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'กรุณากดยอดในบัญชีของคุณ แล้วเลือกสินค้า พร้อมเพิ่มที่ตั้งที่อยู่สาขาขนส่งให้ถูกต้อง',
      });
    } else if (subId === 'refund') {
      setFlowStep('idle');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ขออภัย ทางเราไม่ได้มีการเคลมเงินหรือคืนเงินให้กับทางลูกค้าทุกกรณีที่ชำระเงินมาแล้ว',
      });
      window.setTimeout(() => {
        pushMessage({
          sender: 'store',
          senderRole: 'ai',
          text: 'ลูกค้ามีอะไรให้ช่วยอีกไหมครับ',
        });
      }, 350);
    }
  };

  const handleConfirmOrderLookup = (mode: 'product' | 'not_received') => {
    const cleaned = orderIdInput.trim();
    if (!cleaned) return;

    pushMessage({
      sender: 'customer',
      senderRole: 'customer',
      text: `เลขคำสั่งซื้อ: ${cleaned}`,
      orderId: cleaned,
    });
    setOrderIdInput('');
    setFlowStep('idle');

    if (isAiPaused) return;

    const matchedOrder = orders.find(
      (o) => o.orderId.toLowerCase() === cleaned.toLowerCase()
    );

    if (mode === 'product') {
      if (matchedOrder) {
        pushMessage({
          sender: 'store',
          senderRole: 'ai',
          text: `พบรายละเอียดคำสั่งซื้อ ${matchedOrder.orderId} เรียบร้อยแล้ว (แสดงข้อมูลสำหรับตรวจสอบเท่านั้น ไม่สามารถแก้ไขได้) สามารถพิมพ์สอบถามเพิ่มเติมกับ AI ได้เลยครับ`,
          orderCard: matchedOrder,
        });
      } else {
        pushMessage({
          sender: 'store',
          senderRole: 'ai',
          text: `ไม่พบเลขคำสั่งซื้อ "${cleaned}" ในบัญชีของคุณ กรุณาตรวจสอบรหัสคำสั่งซื้ออีกครั้ง หรือพิมพ์รายละเอียดปัญหาเพิ่มเติมได้เลยครับ`,
        });
      }
      return;
    }

    // Topic 3: Not received order
    pushMessage({
      sender: 'store',
      senderRole: 'ai',
      text: 'ขอบคุณที่แจ้งข้อมูลหรือส่งปัญหาให้กับทางเรา เราจะขอตรวจสอบไม่เกิน 48 ชั่วโมง',
      orderCard: matchedOrder,
    });
    window.setTimeout(() => {
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ท่านต้องการช่วยเหลือหรือสอบถามอะไรเพิ่มเติมอีกไหมครับ',
      });
    }, 350);
  };

  const handleEvidenceFilePick = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const prepared = await prepareChatAttachment(file);
      setPendingEvidence(prepared);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'ไม่สามารถแนบไฟล์นี้ได้'
      );
    }
  };

  const handleConfirmSlipUpload = () => {
    if (!pendingEvidence) return;
    pushMessage({
      sender: 'customer',
      senderRole: 'customer',
      text: 'ส่งหลักฐานสลิปการจ่ายเงินเรียบร้อยแล้ว',
      ...pendingEvidence,
    });
    setPendingEvidence(null);
    setFlowStep('idle');

    if (!isAiPaused) {
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'กรุณารอทางแอดมินร้านเช็กยอด',
      });
    }
  };

  const handleConfirmDamagedEvidence = () => {
    if (!pendingEvidence && !damageComment.trim()) return;
    pushMessage({
      sender: 'customer',
      senderRole: 'customer',
      text:
        damageComment.trim() ||
        'แนบหลักฐานรูปภาพสินค้าที่เสียหายเรียบร้อยแล้ว',
      ...(pendingEvidence || {}),
    });
    setPendingEvidence(null);
    setDamageComment('');
    setFlowStep('idle');

    if (!isAiPaused) {
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ระบบได้รับหลักฐานและรายละเอียดสินค้าเสียหายของคุณแล้ว ทางแอดมินจะเร่งตรวจสอบและติดต่อกลับโดยเร็วที่สุดครับ ลูกค้ามีอะไรให้ช่วยอีกไหมครับ',
      });
    }
  };

  const handleQuickChatFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isLocked) return;
    setUploadError(null);
    try {
      const prepared = await prepareChatAttachment(file);
      pushMessage({
        sender: 'customer',
        senderRole: 'customer',
        text:
          prepared.attachmentType === 'image'
            ? `ส่งรูปภาพ: ${prepared.attachmentName}`
            : `ส่งไฟล์แนบ: ${prepared.attachmentName}`,
        ...prepared,
      });

      if (flowStep === 'payment_upload_slip' && !isAiPaused) {
        setFlowStep('idle');
        pushMessage({
          sender: 'store',
          senderRole: 'ai',
          text: 'กรุณารอทางแอดมินร้านเช็กยอด',
        });
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'ไม่สามารถแนบไฟล์นี้ได้'
      );
    }
  };

  const handleSendTextMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isLocked) return;

    setInputText('');
    setUploadError(null);

    pushMessage({
      sender: 'customer',
      senderRole: 'customer',
      text: trimmed,
    });

    // If waiting for human agent or human agent is active, DO NOT trigger AI auto-replies
    if (isAiPaused) return;

    setIsAiThinking(true);
    try {
      const aiReply = await askSupportAiReply({
        message: trimmed,
        language,
        customerName: resolvedCustomerName,
        recentOrders: orders,
      });
      // Re-check latest session status in case Admin accepted while AI was thinking
      const latest = readSupportSessions().find(
        (s) => s.sessionId === session.sessionId
      );
      if (latest && latest.status === 'ai') {
        pushMessage({
          sender: 'store',
          senderRole: 'ai',
          text: aiReply,
        });
      }
    } finally {
      setIsAiThinking(false);
    }
  };

  const handleConfirmCustomerCloseChat = () => {
    setShowCloseConfirm(false);
    const closed = adminCloseChat(session.sessionId);
    if (closed) setSession(closed);
    setShowRatingModal(true);
    setRatingSubmitted(false);
  };

  const handleSubmitRating = (skip: boolean) => {
    if (!skip) {
      const updated = submitChatFeedback(session.sessionId, {
        rating: ratingStars,
        comment: ratingComment.trim(),
        submittedAt: new Date().toLocaleString('th-TH'),
      });
      if (updated) setSession(updated);
      setRatingSubmitted(true);
      window.setTimeout(() => {
        setShowRatingModal(false);
      }, 900);
    } else {
      setShowRatingModal(false);
    }
  };

  const handleStartNewSession = () => {
    const fresh = getOrCreateSupportSession({
      channel: 'support',
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
      forceNew: true,
    });
    setSession(fresh);
    setFlowStep('idle');
    setRatingComment('');
    setRatingStars(5);
    setRatingSubmitted(false);
  };

  const statusBadge =
    session.status === 'waiting_agent'
      ? {
          text: 'กำลังรอพนักงานตอบกลับ...',
          cls: 'bg-amber-50 border-amber-200 text-amber-800',
          dot: 'bg-amber-500 animate-pulse',
        }
      : session.status === 'agent_active'
      ? {
          text: `พนักงาน: ${session.assignedAdminName || 'แอดมิน'}`,
          cls: 'bg-emerald-50 border-emerald-200 text-emerald-800',
          dot: 'bg-emerald-500',
        }
      : session.status === 'closed'
      ? {
          text: 'ปิดแชตแล้ว',
          cls: 'bg-slate-100 border-slate-200 text-slate-600',
          dot: 'bg-slate-400',
        }
      : {
          text: 'AI & แอดมิน พร้อมให้บริการ',
          cls: 'bg-sky-50 border-sky-200 text-sky-800',
          dot: 'bg-sky-500 animate-pulse',
        };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-4">
      <PageNavBar
        language={language}
        onBack={onBack}
        onGoHome={onGoHome}
      />

      <div className="bg-white rounded-3xl border border-sky-200/90 shadow-lg shadow-sky-900/5 overflow-hidden flex flex-col">
        {/* Chat Header: Admin Logo + Name "แอดมิน" ONLY (No external WhatsApp/Facebook links) */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#38BDF8] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-11 h-11 rounded-2xl bg-white p-0.5 shadow-md shrink-0 overflow-hidden">
              <img
                src={ADMIN_AVATAR_URL}
                alt="แอดมิน"
                className="w-full h-full object-cover rounded-[14px]"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-base sm:text-lg font-bold tracking-tight truncate">
                  แอดมิน
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/20 text-[10px] font-bold backdrop-blur-xs">
                  <ShieldCheck className="w-3 h-3" />
                  Official Support
                </span>
              </div>
              <p className="text-[11px] text-sky-50 truncate">
                {session.status === 'agent_active'
                  ? `กำลังสนทนากับพนักงาน ${session.assignedAdminName || 'แอดมิน'}`
                  : 'แชตบริการลูกค้าภายในแอป Mini Shop (รองรับรูปภาพ กล้อง และไฟล์สูงสุด 100 MB)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-bold ${statusBadge.cls}`}
            >
              <span className={`w-2 h-2 rounded-full ${statusBadge.dot}`} />
              <span>{statusBadge.text}</span>
            </span>

            {!isLocked && (
              <button
                type="button"
                onClick={() => setShowCloseConfirm(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-rose-500 text-white text-xs font-bold border border-white/30 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>ปิดแชต</span>
              </button>
            )}
          </div>
        </div>

        {/* 5 Quick-Select Support Topics (Always available when chat is open) */}
        {!isLocked && (
          <div className="px-4 py-3 bg-[#F0F8FF] border-b border-sky-100 space-y-2">
            <p className="text-[11px] font-bold text-sky-900 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-600" />
              <span>หัวข้อช่วยเหลือด่วน (เลือกหัวข้อที่ต้องการติดต่อ)</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => handleSelectTopic(topic.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer text-left ${
                    topic.id === 'agent'
                      ? 'bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700 shadow-xs'
                      : 'bg-white text-sky-900 border-sky-200 hover:border-sky-400 hover:bg-sky-50'
                  }`}
                >
                  {topic.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages Area */}
        <div className="p-4 sm:p-5 h-[400px] sm:h-[440px] overflow-y-auto bg-gradient-to-b from-[#F8FCFF] to-white space-y-3">
          {session.messages.map((msg) => {
            if (msg.senderRole === 'system') {
              return (
                <div key={msg.id} className="flex justify-center my-2">
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-900 text-center">
                    <UserCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>{msg.text}</span>
                  </div>
                </div>
              );
            }

            const isCustomer = msg.sender === 'customer';
            const senderLabel = isCustomer
              ? resolvedCustomerName
              : msg.senderRole === 'admin' && msg.adminProfileName
              ? `แอดมิน (${msg.adminProfileName})`
              : msg.senderRole === 'ai'
              ? 'แอดมิน (AI)'
              : 'แอดมิน';

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isCustomer ? 'items-end' : 'items-start'
                }`}
              >
                <span className="text-[10px] font-medium text-slate-400 mb-1 px-1">
                  {senderLabel} · {msg.timeLabel}
                </span>

                <div
                  className={`max-w-[86%] sm:max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed break-words space-y-2 ${
                    isCustomer
                      ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white rounded-br-sm shadow-sm'
                      : 'bg-white text-slate-800 border border-sky-100 rounded-bl-sm shadow-xs'
                  }`}
                >
                  {msg.text && <p className="whitespace-pre-line">{msg.text}</p>}

                  {/* Attachment Preview */}
                  {msg.attachmentUrl && msg.attachmentType === 'image' && (
                    <a
                      href={msg.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-xl overflow-hidden border border-white/20 bg-black/5"
                    >
                      <img
                        src={msg.attachmentUrl}
                        alt={msg.attachmentName || 'แนบรูปภาพ'}
                        className="max-h-52 w-auto object-contain rounded-lg"
                      />
                    </a>
                  )}

                  {msg.attachmentUrl && msg.attachmentType === 'file' && (
                    <a
                      href={msg.attachmentUrl}
                      download={msg.attachmentName || 'attachment'}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${
                        isCustomer
                          ? 'bg-white/15 border-white/25 text-white hover:bg-white/25'
                          : 'bg-sky-50 border-sky-200 text-sky-900 hover:bg-sky-100'
                      }`}
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      <span className="truncate max-w-[200px]">
                        {msg.attachmentName || 'ไฟล์แนบ'}
                      </span>
                      {typeof msg.attachmentSizeBytes === 'number' && (
                        <span className="text-[10px] opacity-80 shrink-0">
                          ({formatFileSize(msg.attachmentSizeBytes)})
                        </span>
                      )}
                    </a>
                  )}

                  {/* Read-Only Order Card (Topic 1 & 3) */}
                  {msg.orderCard && (
                    <div className="mt-2 p-3 rounded-xl bg-[#F4FAFF] border border-sky-200 text-slate-800 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-sky-100">
                        <span className="font-bold text-sky-950 flex items-center gap-1">
                          <Package className="w-3.5 h-3.5 text-sky-600" />
                          <span>คำสั่งซื้อ {msg.orderCard.orderId}</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[10px] font-bold">
                          อ่านอย่างเดียว
                        </span>
                      </div>
                      <p>
                        <span className="text-slate-500">รายการสินค้า:</span>{' '}
                        <span className="font-semibold">
                          {msg.orderCard.itemsSummary}
                        </span>
                      </p>
                      <p>
                        <span className="text-slate-500">ยอดรวม:</span>{' '}
                        <span className="font-bold text-sky-800 font-mono-tabular">
                          {formatPrice(msg.orderCard.total)}
                        </span>
                      </p>
                      <p>
                        <span className="text-slate-500">สถานะชำระเงิน:</span>{' '}
                        <span className="font-semibold">
                          {msg.orderCard.paymentStatus}
                        </span>
                      </p>
                      <p>
                        <span className="text-slate-500">สถานะจัดส่ง:</span>{' '}
                        <span className="font-semibold">
                          {msg.orderCard.trackingStatus}
                        </span>
                      </p>
                      <p>
                        <span className="text-slate-500">ปลายทาง:</span>{' '}
                        <span>
                          {msg.orderCard.province} · {msg.orderCard.shippingBranch}
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isAiThinking && (
            <div className="flex items-center gap-2 text-xs text-sky-700 px-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>แอดมิน AI กำลังพิมพ์คำตอบ...</span>
            </div>
          )}

          {/* Contextual Interactive Panels inside Chat */}
          {!isLocked && !isAiPaused && flowStep === 'payment_sub_options' && (
            <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2">
              <p className="text-xs font-bold text-sky-950">
                เลือกปัญหาการชำระเงินที่พบ:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PAYMENT_SUB_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectPaymentSubOption(opt.id)}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-sky-600 hover:text-white text-sky-900 border border-sky-200 text-xs font-semibold text-left transition-colors cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isLocked &&
            !isAiPaused &&
            (flowStep === 'product_order_id' ||
              flowStep === 'not_received_order_id') && (
              <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2.5">
                <p className="text-xs font-bold text-sky-950">
                  กรอกเลขคำสั่งซื้อ (Order ID) เพื่อตรวจสอบ:
                </p>
                {orders.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {orders.slice(0, 4).map((o) => (
                      <button
                        key={o.orderId}
                        type="button"
                        onClick={() => setOrderIdInput(o.orderId)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-sky-200 text-[11px] font-mono-tabular font-semibold text-sky-800 hover:bg-sky-100 cursor-pointer"
                      >
                        {o.orderId}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={orderIdInput}
                    onChange={(e) => setOrderIdInput(e.target.value)}
                    placeholder="เช่น ORD-123456"
                    className="flex-1 px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500 font-mono-tabular"
                  />
                  <button
                    type="button"
                    disabled={!orderIdInput.trim()}
                    onClick={() =>
                      handleConfirmOrderLookup(
                        flowStep === 'product_order_id'
                          ? 'product'
                          : 'not_received'
                      )
                    }
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer"
                  >
                    ยืนยัน
                  </button>
                </div>
              </div>
            )}

          {!isLocked && !isAiPaused && flowStep === 'payment_upload_slip' && (
            <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2.5">
              <p className="text-xs font-bold text-sky-950">
                อัปโหลดหลักฐานสลิปการจ่ายเงิน แล้วกดยืนยัน:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-sky-600" />
                  <span>เลือกรูปสลิป</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEvidenceFilePick}
                    className="hidden"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer">
                  <Camera className="w-4 h-4 text-sky-600" />
                  <span>ถ่ายรูปสลิป</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleEvidenceFilePick}
                    className="hidden"
                  />
                </label>
              </div>
              {pendingEvidence && (
                <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-sky-200">
                  <div className="flex items-center gap-2 min-w-0">
                    {pendingEvidence.attachmentType === 'image' && (
                      <img
                        src={pendingEvidence.attachmentUrl}
                        alt="slip"
                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                      />
                    )}
                    <span className="text-xs font-medium text-slate-700 truncate">
                      {pendingEvidence.attachmentName}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmSlipUpload}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    ยืนยันส่งสลิป
                  </button>
                </div>
              )}
            </div>
          )}

          {!isLocked && !isAiPaused && flowStep === 'damaged_item_evidence' && (
            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2.5">
              <p className="text-xs font-bold text-rose-900">
                แนบรูปภาพหลักฐานสินค้าเสียหาย และพิมพ์คอมเมนต์รายละเอียด:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-rose-900 hover:bg-rose-50 cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-rose-600" />
                  <span>แนบรูปสินค้าเสียหาย</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEvidenceFilePick}
                    className="hidden"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-rose-900 hover:bg-rose-50 cursor-pointer">
                  <Camera className="w-4 h-4 text-rose-600" />
                  <span>ถ่ายรูปหลักฐาน</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleEvidenceFilePick}
                    className="hidden"
                  />
                </label>
              </div>
              {pendingEvidence && pendingEvidence.attachmentType === 'image' && (
                <div className="flex items-center gap-2 p-2 rounded-xl bg-white border border-rose-200">
                  <img
                    src={pendingEvidence.attachmentUrl}
                    alt="damaged evidence"
                    className="w-12 h-12 rounded-lg object-cover shrink-0"
                  />
                  <span className="text-xs text-slate-700 truncate flex-1">
                    {pendingEvidence.attachmentName}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingEvidence(null)}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={damageComment}
                  onChange={(e) => setDamageComment(e.target.value)}
                  placeholder="ระบุอาการเสียหายของสินค้าและเลขคำสั่งซื้อ..."
                  className="flex-1 px-3 py-2 text-xs bg-white border border-rose-200 rounded-xl focus:outline-none focus:border-rose-400"
                />
                <button
                  type="button"
                  disabled={!pendingEvidence && !damageComment.trim()}
                  onClick={handleConfirmDamagedEvidence}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer"
                >
                  ยืนยันส่งหลักฐาน
                </button>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Upload Error */}
        {uploadError && (
          <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-xs font-semibold text-rose-700 flex items-center justify-between">
            <span>{uploadError}</span>
            <button
              type="button"
              onClick={() => setUploadError(null)}
              className="p-0.5 text-rose-500 hover:text-rose-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Chat Input Bar OR Closed Session Restart Bar */}
        {isLocked ? (
          <div className="p-4 bg-slate-50 border-t border-sky-100 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-slate-600">
              การสนทนานี้ปิดลงแล้ว ไม่สามารถพิมพ์ข้อความต่อได้
            </p>
            <div className="flex items-center gap-2">
              {!session.feedback && (
                <button
                  type="button"
                  onClick={() => setShowRatingModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>ให้คะแนนการบริการ</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleStartNewSession}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>เริ่มแชตใหม่</span>
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSendTextMessage}
            className="p-3 bg-white border-t border-sky-100 flex items-center gap-1.5 sm:gap-2"
          >
            {/* Image Upload */}
            <label
              title="ส่งรูปภาพ"
              className="p-2 rounded-xl text-sky-700 hover:bg-sky-50 border border-sky-100 cursor-pointer shrink-0 transition-colors"
            >
              <ImagePlus className="w-4 h-4" />
              <input
                type="file"
                accept="image/*"
                onChange={handleQuickChatFileUpload}
                className="hidden"
              />
            </label>

            {/* Camera Capture */}
            <label
              title="ถ่ายรูปจากกล้อง"
              className="p-2 rounded-xl text-sky-700 hover:bg-sky-50 border border-sky-100 cursor-pointer shrink-0 transition-colors"
            >
              <Camera className="w-4 h-4" />
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleQuickChatFileUpload}
                className="hidden"
              />
            </label>

            {/* Any File Upload (Max 100 MB) */}
            <label
              title="แนบไฟล์ (สูงสุด 100 MB)"
              className="p-2 rounded-xl text-sky-700 hover:bg-sky-50 border border-sky-100 cursor-pointer shrink-0 transition-colors"
            >
              <Paperclip className="w-4 h-4" />
              <input
                type="file"
                onChange={handleQuickChatFileUpload}
                className="hidden"
              />
            </label>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                session.status === 'waiting_agent'
                  ? 'พิมพ์ข้อความเพิ่มเติมรอพนักงานตอบกลับ...'
                  : 'พิมพ์ข้อความถึงแอดมิน...'
              }
              className="flex-1 min-w-0 px-3.5 py-2 text-xs sm:text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500 bg-[#F8FCFF] focus:bg-white"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isAiThinking}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 disabled:from-slate-300 disabled:to-slate-300 rounded-xl transition-all shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">ส่ง</span>
            </button>
          </form>
        )}
      </div>

      {/* Close Chat Confirmation Dialog */}
      {showCloseConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-sky-200 max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-slate-900">
              ยืนยันการปิดแชต?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              คุณต้องการออกและปิดการสนทนานี้ใช่หรือไม่ หากปิดแชตแล้วคุณสามารถให้คะแนนความพึงพอใจได้ทันที
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCloseConfirm(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmCustomerCloseChat}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                สืบต่อ / ออก
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1–5 Star Service Rating Modal */}
      {showRatingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-sky-200 max-w-md w-full p-6 space-y-5 shadow-2xl">
            {ratingSubmitted ? (
              <div className="py-6 text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <h3 className="font-display text-lg font-bold text-slate-900">
                  ขอบคุณสำหรับคะแนนประเมิน!
                </h3>
                <p className="text-xs text-slate-500">
                  เรานำคำแนะนำของคุณไปพัฒนาการบริการให้ดียิ่งขึ้น
                </p>
              </div>
            ) : (
              <>
                <div className="text-center space-y-1">
                  <h3 className="font-display text-lg font-bold text-sky-950">
                    ให้คะแนนการบริการ
                  </h3>
                  <p className="text-xs text-slate-500">
                    กรุณาให้คะแนนความพึงพอใจ 1–5 ดาว และแสดงความคิดเห็นเพิ่มเติมได้
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2 py-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingStars(star)}
                      className="p-1.5 transition-transform hover:scale-110 cursor-pointer"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          star <= ratingStars
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                  placeholder="คอมเมนต์หรือข้อเสนอแนะเพิ่มเติม (ไม่บังคับ)..."
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500 bg-[#F8FCFF]"
                />

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleSubmitRating(true)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    ข้าม
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmitRating(false)}
                    className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                  >
                    ส่งคะแนน
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
