export const GMAIL_WEBHOOK_ENDPOINT = '/api/notifications/gmail-webhook';

export interface GmailWebhookPayload {
  subject: string;
  message: string;
  eventType?: string;
  orderId?: string;
  applicationId?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  itemsSummary?: string;
  shippingBranch?: string;
  paymentMethodLabel?: string;
  paymentAccountUsed?: string;
  storeName?: string;
  total?: number;
  paymentStatus?: string;
  timestamp?: string;
}

/**
 * Sends a fire-and-forget notification via the server-side Gmail Webhook relay.
 * Prevents browser-side 403/CORS console errors when Apps Script rejects direct client requests.
 */
export async function sendGmailWebhookNotification(
  subject: string,
  message: string,
  meta?: Omit<GmailWebhookPayload, 'subject' | 'message'>
): Promise<boolean> {
  const cleanSubject = subject.trim();
  const cleanMessage = message.trim();
  if (!cleanSubject || !cleanMessage) return false;

  try {
    const res = await fetch(GMAIL_WEBHOOK_ENDPOINT, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        subject: cleanSubject,
        message: cleanMessage,
        ...meta,
      }),
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => null)) as { forwarded?: boolean } | null;
    return Boolean(data?.forwarded);
  } catch {
    // Non-blocking: webhook errors must never disrupt customer UX
    return false;
  }
}

export function notifySupportContactWebhook(params: {
  customerName?: string;
  customerId?: string;
  phone?: string;
  topic?: string;
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const lines = [
    `🔔 ລູກຄ້າຕິດຕໍ່ສູນບໍລິການ: ${params.customerName || 'ລູກຄ້າທົ່ວໄປ'} (${params.phone || '-'})`,
    `ລະຫັດສະມາຊິກ: ${params.customerId || '-'}`,
    `ຫົວຂໍ້: ${params.topic || 'ເປີດໜ້າຕິດຕໍ່ສູນບໍລິການ'}`,
    `ເວລາ: ${timeStr}`,
    `ເປີດເວັບ: https://www.minishoplaos.net`,
  ];
  return sendGmailWebhookNotification(
    `🔔 [Mini Shop] ລູກຄ້າຕິດຕໍ່ສູນບໍລິການ — ${params.customerName || 'ລູກຄ້າ'}`,
    lines.join('\n'),
    {
      eventType: 'support_contact',
      customerId: params.customerId,
      customerName: params.customerName,
      customerPhone: params.phone,
      timestamp: timeStr,
    }
  );
}

export function notifyQrPaymentOpenedWebhook(params: {
  orderId: string;
  itemsSummary: string;
  total: number;
  customerName: string;
  customerId?: string;
  customerPhone: string;
  shippingBranch?: string;
  paymentMethodLabel?: string;
  paymentAccountUsed?: string;
  mode?: 'store' | 'game_topup';
  storeName?: string;
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const isGame = params.mode === 'game_topup';
  const modeLabel = isGame ? 'ເຕີມເກມ (Game Top-Up)' : 'ຮ້ານຄ້າທົ່ວໄປ';
  const formattedTotal = `₭${Math.round(params.total || 0).toLocaleString('en-US')}`;
  const lines = [
    `💳 ລູກຄ້າເປີດໜ້າ QR ຊຳລະເງິນ (${modeLabel}) — ${formattedTotal}`,
    `1. ຂໍ້ມູນລູກຄ້າ: ${params.customerName} (${params.customerId || '-'}) · ໂທ ${params.customerPhone}`,
    `2. ລາຍການອໍເດີ້ #${params.orderId}${params.storeName ? ` (${params.storeName})` : ''}: ${params.itemsSummary}`,
    `3. ຍອດເງິນ & ຊ່ອງທາງ: ${formattedTotal} · ${params.paymentMethodLabel || 'QR ໂອນເງິນ'}${params.paymentAccountUsed ? ` (${params.paymentAccountUsed})` : ''}`,
    `4. ການຈັດສົ່ງ & ເວລາ: ${params.shippingBranch || (isGame ? 'ເຕີມເກມອອນລາຍ' : '-')} · ${timeStr}`,
  ];
  return sendGmailWebhookNotification(
    isGame
      ? `💳 [Mini Shop] ລູກຄ້າເປີດ QR ເຕີມເກມ ${formattedTotal} (${params.customerName})`
      : `💳 [Mini Shop] ລູກຄ້າເປີດ QR ຊຳລະເງິນ ${formattedTotal} #${params.orderId}`,
    lines.join('\n'),
    {
      eventType: isGame ? 'qr_payment_game_topup' : 'qr_payment_opened',
      orderId: params.orderId,
      customerId: params.customerId,
      customerName: params.customerName,
      customerPhone: params.customerPhone,
      itemsSummary: params.itemsSummary,
      shippingBranch: params.shippingBranch,
      paymentMethodLabel: params.paymentMethodLabel,
      paymentAccountUsed: params.paymentAccountUsed,
      storeName: params.storeName,
      total: params.total,
      paymentStatus: 'ລໍຖ້າກວດສອບການຊຳລະເງິນ',
      timestamp: timeStr,
    }
  );
}

export function notifyShopApplicationWebhook(params: {
  applicationId?: string;
  storeName: string;
  ownerFullName: string;
  phone: string;
  province: string;
  district: string;
  village: string;
  email?: string;
  productCategoryText?: string;
  shopType?: 'general' | 'game_topup';
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const shopTypeLabel =
    params.shopType === 'game_topup' ? 'ຮ້ານເຕີມເກມ' : 'ຮ້ານຄ້າທົ່ວໄປ';
  const lines = [
    `🏪 ຄຳຂໍສະໝັກເປີດ${shopTypeLabel}ໃໝ່: ${params.storeName} (${params.ownerFullName})`,
    ...(params.applicationId ? [`ລະຫັດຄຳຂໍ: ${params.applicationId}`] : []),
    `ເບີໂທ: ${params.phone}`,
    `ປະເພດສິນຄ້າ: ${params.productCategoryText || '-'}`,
    `ອີເມວຮ້ານ: ${params.email || '-'}`,
    `ທີ່ຕັ້ງຮ້ານ: ບ້ານ ${params.village}, ${params.district}, ${params.province}`,
    `ເວລາ: ${timeStr}`,
    `ເປີດເວັບ: https://www.minishoplaos.net`,
  ];
  return sendGmailWebhookNotification(
    `🏪 [Mini Shop] ຄຳຂໍສະໝັກເປີດ${shopTypeLabel}ໃໝ່ — ${params.storeName}`,
    lines.join('\n'),
    {
      eventType: 'shop_application',
      applicationId: params.applicationId,
      orderId: params.applicationId,
      storeName: params.storeName,
      customerName: params.ownerFullName,
      customerPhone: params.phone,
      shippingBranch: `${params.village}, ${params.district}, ${params.province}`,
      timestamp: timeStr,
    }
  );
}

export function notifyKycSubmittedWebhook(params: {
  customerName: string;
  customerId: string;
  phone: string;
  docType?: string;
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const lines = [
    `🪪 ຄຳຂໍຢືນຢັນຕົວຕົນ KYC ໃໝ່: ${params.customerName} (${params.customerId})`,
    `ເບີໂທ: ${params.phone}`,
    ...(params.docType ? [`ປະເພດເອກະສານ: ${params.docType}`] : []),
    `ເວລາ: ${timeStr}`,
    `ເປີດເວັບ: https://www.minishoplaos.net`,
  ];
  return sendGmailWebhookNotification(
    `🪪 [Mini Shop] ຄຳຂໍຢືນຢັນຕົວຕົນ KYC ໃໝ່ — ${params.customerName} (${params.customerId})`,
    lines.join('\n'),
    {
      eventType: 'kyc_submitted',
      customerId: params.customerId,
      customerName: params.customerName,
      customerPhone: params.phone,
      timestamp: timeStr,
    }
  );
}
