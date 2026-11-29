import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  FileText,
  Headphones,
  ImagePlus,
  LogOut,
  MessageSquare,
  Paperclip,
  Send,
  Star,
  Store,
  UserCheck,
} from 'lucide-react';
import { AppLanguage, SupportChatSession } from '../../types/shop';
import {
  adminAcceptChat,
  adminCloseChat,
  appendMessageToSession,
  fetchSessionsFromServer,
  formatChatClock,
  formatFileSize,
  markSessionReadByAdmin,
  prepareChatAttachment,
  readSupportSessions,
  SUPPORT_CHAT_UPDATED_EVENT,
} from '../../services/supportChatService';

interface AdminChatCenterTabProps {
  language: AppLanguage;
  adminDisplayName: string;
}

export const AdminChatCenterTab: React.FC<AdminChatCenterTabProps> = ({
  adminDisplayName,
}) => {
  const [sessions, setSessions] = useState<SupportChatSession[]>(() =>
    readSupportSessions()
  );
  const [channelTab, setChannelTab] = useState<'support' | 'store'>('support');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncLocal = () => setSessions(readSupportSessions());
    window.addEventListener(SUPPORT_CHAT_UPDATED_EVENT, syncLocal);
    window.addEventListener('storage', syncLocal);
    void fetchSessionsFromServer().then(setSessions);

    const timer = window.setInterval(() => {
      void fetchSessionsFromServer().then(setSessions);
    }, 3500);

    return () => {
      window.removeEventListener(SUPPORT_CHAT_UPDATED_EVENT, syncLocal);
      window.removeEventListener('storage', syncLocal);
      window.clearInterval(timer);
    };
  }, []);

  const filteredSessions = useMemo(() => {
    return sessions
      .filter((s) => s.channel === channelTab)
      .sort((a, b) => {
        if (a.status === 'waiting_agent' && b.status !== 'waiting_agent') return -1;
        if (b.status === 'waiting_agent' && a.status !== 'waiting_agent') return 1;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });
  }, [sessions, channelTab]);

  const activeSession = useMemo(() => {
    if (selectedSessionId) {
      const found = filteredSessions.find((s) => s.sessionId === selectedSessionId);
      if (found) return found;
    }
    return filteredSessions[0] || null;
  }, [filteredSessions, selectedSessionId]);

  useEffect(() => {
    if (activeSession?.sessionId) {
      markSessionReadByAdmin(activeSession.sessionId);
    }
  }, [activeSession?.sessionId, activeSession?.messages.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages.length]);

  const waitingSupportCount = useMemo(
    () =>
      sessions.filter(
        (s) => s.channel === 'support' && s.status === 'waiting_agent'
      ).length,
    [sessions]
  );

  const unreadStoreCount = useMemo(
    () =>
      sessions
        .filter((s) => s.channel === 'store')
        .reduce((sum, s) => sum + (s.unreadByAdmin || 0), 0),
    [sessions]
  );

  const handleAcceptChat = (session: SupportChatSession) => {
    const updated = adminAcceptChat(
      session.sessionId,
      adminDisplayName || 'แอดมิน'
    );
    if (updated) {
      setSessions(readSupportSessions());
    }
  };

  const handleCloseChat = (session: SupportChatSession) => {
    const updated = adminCloseChat(
      session.sessionId,
      adminDisplayName || 'แอดมิน'
    );
    if (updated) {
      setSessions(readSupportSessions());
    }
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || activeSession.status === 'closed') return;
    const trimmed = replyText.trim();
    if (!trimmed) return;
    setReplyText('');

    const now = Date.now();
    const isStore = activeSession.channel === 'store';
    appendMessageToSession(
      activeSession.sessionId,
      {
        id: `adm-msg-${now}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'store',
        senderRole: isStore ? 'store' : 'admin',
        channel: activeSession.channel,
        sessionId: activeSession.sessionId,
        storeId: activeSession.storeId,
        storeName: isStore ? activeSession.storeName : 'แอดมิน',
        adminProfileName: adminDisplayName || 'แอดมิน',
        text: trimmed,
        timeLabel: formatChatClock(),
        timestamp: now,
        customerId: activeSession.customerId,
        customerName: activeSession.customerName,
        customerPhone: activeSession.customerPhone,
      },
      { unreadByAdmin: 0 }
    );
    setSessions(readSupportSessions());
  };

  const handleAttachAdminFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeSession || activeSession.status === 'closed') return;
    setUploadError(null);
    try {
      const prepared = await prepareChatAttachment(file);
      const now = Date.now();
      const isStore = activeSession.channel === 'store';
      appendMessageToSession(
        activeSession.sessionId,
        {
          id: `adm-file-${now}`,
          sender: 'store',
          senderRole: isStore ? 'store' : 'admin',
          channel: activeSession.channel,
          sessionId: activeSession.sessionId,
          storeId: activeSession.storeId,
          storeName: isStore ? activeSession.storeName : 'แอดมิน',
          adminProfileName: adminDisplayName || 'แอดมิน',
          text:
            prepared.attachmentType === 'image'
              ? `ส่งรูปภาพ: ${prepared.attachmentName}`
              : `ส่งไฟล์แนบ: ${prepared.attachmentName}`,
          timeLabel: formatChatClock(),
          timestamp: now,
          customerId: activeSession.customerId,
          customerName: activeSession.customerName,
          customerPhone: activeSession.customerPhone,
          ...prepared,
        },
        { unreadByAdmin: 0 }
      );
      setSessions(readSupportSessions());
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'ไม่สามารถแนบไฟล์ได้'
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-sky-200 rounded-2xl p-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setChannelTab('support');
              setSelectedSessionId(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              channelTab === 'support'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
            }`}
          >
            <Headphones className="w-4 h-4" />
            <span>แชตศูนย์บริการ / รอพนักงาน</span>
            {waitingSupportCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold animate-pulse">
                รอรับ {waitingSupportCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setChannelTab('store');
              setSelectedSessionId(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              channelTab === 'store'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>แชตร้านค้าทั้งหมด</span>
            {unreadStoreCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold">
                {unreadStoreCount}
              </span>
            )}
          </button>
        </div>

        <p className="text-xs text-slate-500 px-2">
          ชื่อโปรไฟล์แอดมินปัจจุบัน:{' '}
          <span className="font-bold text-sky-900">{adminDisplayName || 'แอดมิน'}</span>
        </p>
      </div>

      {/* Main Split Chat Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Session List */}
        <div className="lg:col-span-4 bg-white border border-sky-200 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-[#F4FAFF] border-b border-sky-100 text-xs font-bold text-sky-950">
            {channelTab === 'support'
              ? `รายการแชตศูนย์บริการ (${filteredSessions.length})`
              : `รายการแชตร้านค้า (${filteredSessions.length})`}
          </div>

          <div className="max-h-[520px] overflow-y-auto divide-y divide-slate-100">
            {filteredSessions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                <MessageSquare className="w-7 h-7 text-sky-200 mx-auto" />
                <p>ยังไม่มีข้อความแชตในหมวดนี้</p>
              </div>
            ) : (
              filteredSessions.map((s) => {
                const isSelected = activeSession?.sessionId === s.sessionId;
                const lastMsg = s.messages[s.messages.length - 1];
                return (
                  <button
                    key={s.sessionId}
                    type="button"
                    onClick={() => setSelectedSessionId(s.sessionId)}
                    className={`w-full text-left p-3.5 transition-colors cursor-pointer space-y-1 ${
                      isSelected ? 'bg-sky-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {s.customerName}{' '}
                        <span className="text-[10px] font-normal text-slate-500">
                          ({s.customerPhone})
                        </span>
                      </p>
                      {s.status === 'waiting_agent' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold animate-pulse shrink-0">
                          <BellRing className="w-3 h-3" />
                          รอพนักงาน
                        </span>
                      )}
                      {s.status === 'agent_active' && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold shrink-0">
                          รับแชตแล้ว
                        </span>
                      )}
                      {s.status === 'closed' && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold shrink-0">
                          ปิดแล้ว
                        </span>
                      )}
                    </div>
                    {s.channel === 'store' && s.storeName && (
                      <p className="text-[11px] font-bold text-sky-700 truncate">
                        ร้าน: {s.storeName}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-500 truncate">
                      {lastMsg?.text || 'ส่งไฟล์แนบ'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Conversation */}
        <div className="lg:col-span-8 bg-white border border-sky-200 rounded-2xl overflow-hidden flex flex-col">
          {!activeSession ? (
            <div className="p-12 text-center text-sm text-slate-400">
              เลือกห้องสนทนาด้านซ้ายเพื่ออ่านและตอบกลับลูกค้า
            </div>
          ) : (
            <>
              {/* Top Action Bar */}
              <div className="px-4 py-3.5 bg-gradient-to-r from-[#EFF7FF] to-white border-b border-sky-100 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {activeSession.customerName} · {activeSession.customerId}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {activeSession.channel === 'store'
                      ? `ตอบในนามร้านค้า: ${activeSession.storeName}`
                      : activeSession.status === 'agent_active'
                      ? `ผู้ดูแลแชต: ${activeSession.assignedAdminName || adminDisplayName}`
                      : activeSession.status === 'waiting_agent'
                      ? 'ลูกค้ารอพนักงานตอบกลับ (AI หยุดทำงานแล้ว)'
                      : 'AI กำลังสนทนา — แอดมินสามารถพิมพ์แทรกหรือกดยืนยันแชตได้ทันที'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeSession.status !== 'closed' &&
                    activeSession.channel === 'support' &&
                    activeSession.status !== 'agent_active' && (
                      <button
                        type="button"
                        onClick={() => handleAcceptChat(activeSession)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>ยืนยันแชต</span>
                      </button>
                    )}

                  {activeSession.status !== 'closed' && (
                    <button
                      type="button"
                      onClick={() => handleCloseChat(activeSession)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>ปิดแชต</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="p-4 h-[380px] overflow-y-auto bg-[#F8FCFF] space-y-2.5">
                {activeSession.messages.map((msg) => {
                  const isCustomer = msg.sender === 'customer';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isCustomer ? 'items-start' : 'items-end'
                      }`}
                    >
                      <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                        {isCustomer
                          ? activeSession.customerName
                          : msg.senderRole === 'ai'
                          ? 'AI บอต'
                          : msg.adminProfileName || msg.storeName || 'แอดมิน'}{' '}
                        · {msg.timeLabel}
                      </span>
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm leading-relaxed break-words space-y-1.5 ${
                          isCustomer
                            ? 'bg-white border border-sky-100 text-slate-800 rounded-bl-sm'
                            : 'bg-sky-600 text-white rounded-br-sm'
                        }`}
                      >
                        {msg.text && <p className="whitespace-pre-line">{msg.text}</p>}
                        {msg.attachmentUrl && msg.attachmentType === 'image' && (
                          <img
                            src={msg.attachmentUrl}
                            alt={msg.attachmentName || 'image'}
                            className="max-h-44 rounded-lg object-contain"
                          />
                        )}
                        {msg.attachmentUrl && msg.attachmentType === 'file' && (
                          <a
                            href={msg.attachmentUrl}
                            download={msg.attachmentName || 'file'}
                            className="flex items-center gap-1.5 text-xs underline"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>
                              {msg.attachmentName} (
                              {formatFileSize(msg.attachmentSizeBytes || 0)})
                            </span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Customer Rating Display (if submitted) */}
              {activeSession.feedback && (
                <div className="px-4 py-3 bg-amber-50 border-t border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <CheckCircle2 className="w-4 h-4 text-amber-600" />
                    <span>คะแนนจากลูกค้า:</span>
                    <span className="inline-flex items-center gap-0.5">
                      {Array.from({ length: activeSession.feedback.rating }).map(
                        (_, i) => (
                          <Star
                            key={i}
                            className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                          />
                        )
                      )}
                    </span>
                  </div>
                  {activeSession.feedback.comment && (
                    <span className="text-amber-800">
                      “{activeSession.feedback.comment}”
                    </span>
                  )}
                </div>
              )}

              {uploadError && (
                <div className="px-4 py-2 bg-rose-50 text-rose-700 text-xs font-semibold border-t border-rose-200">
                  {uploadError}
                </div>
              )}

              {/* Reply Input */}
              {activeSession.status === 'closed' ? (
                <div className="p-3 bg-slate-50 border-t border-sky-100 text-center text-xs font-semibold text-slate-500">
                  การสนทนานี้ปิดเรียบร้อยแล้ว
                </div>
              ) : (
                <form
                  onSubmit={handleSendReply}
                  className="p-3 bg-white border-t border-sky-100 flex items-center gap-2"
                >
                  <label className="p-2 rounded-xl text-sky-700 hover:bg-sky-50 border border-sky-100 cursor-pointer shrink-0">
                    <ImagePlus className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAttachAdminFile}
                      className="hidden"
                    />
                  </label>
                  <label className="p-2 rounded-xl text-sky-700 hover:bg-sky-50 border border-sky-100 cursor-pointer shrink-0">
                    <Paperclip className="w-4 h-4" />
                    <input
                      type="file"
                      onChange={handleAttachAdminFile}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={
                      activeSession.channel === 'store'
                        ? `พิมพ์ตอบลูกค้าในนาม ${activeSession.storeName}...`
                        : 'พิมพ์ข้อความตอบกลับลูกค้า...'
                    }
                    className="flex-1 min-w-0 px-3.5 py-2 text-xs sm:text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ส่ง</span>
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
