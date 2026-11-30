export const GMAIL_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycby9yFBt07NP26lX7_iEKKSkNHfHPqx_HYCZsT9Qdu3LPPsvXP7oRRHPS5ibogH0-m09uA/exec';

export interface GmailWebhookPayload {
  subject: string;
  message: string;
}

/**
 * Sends a fire-and-forget notification to the Google Apps Script Gmail Webhook.
 * Uses mode: 'no-cors' with text/plain JSON body so Apps Script doPost(e)
 * receives e.postData.contents cleanly without CORS preflight failures.
 */
export async function sendGmailWebhookNotification(
  subject: string,
  message: string
): Promise<void> {
  const cleanSubject = subject.trim();
  const cleanMessage = message.trim();
  if (!cleanSubject || !cleanMessage) return;

  try {
    await fetch(GMAIL_WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        subject: cleanSubject,
        message: cleanMessage,
      }),
    });
  } catch {
    // Non-blocking: webhook errors must never disrupt customer UX
  }
}

export function notifySupportContactWebhook(params: {
  customerName?: string;
  customerId?: string;
  phone?: string;
  topic?: string;
}): Promise<void> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const lines = [
    'ແຈ້ງເຕືອນ: ລູກຄ້າກົດຕິດຕໍ່ສູນບໍລິການ (Customer Support)',
    `ຊື່ລູກຄ້າ: ${params.customerName || 'ລູກຄ້າທົ່ວໄປ'}`,
    `ລະຫັດສະມາຊິກ: ${params.customerId || '-'}`,
    `ເບີໂທລະສັບ: ${params.phone || '-'}`,
    `ຫົວຂໍ້ທີ່ເລືອກ: ${params.topic || 'ເປີດໜ້າຕິດຕໍ່ສູນບໍລິການ'}`,
    `ເວລາ: ${timeStr}`,
  ];
  return sendGmailWebhookNotification(
    'แจ้งเตือน: ลูกค้าติดต่อศูนย์บริการ',
    lines.join('\n')
  );
}

export function notifyQrPaymentOpenedWebhook(params: {
  orderId: string;
  itemsSummary: string;
  total: number;
  customerName: string;
  customerId?: string;
  customerPhone: string;
}): Promise<void> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const lines = [
    'ແຈ້ງເຕືອນ: ລູກຄ້າກຳລັງຊຳລະເງິນ (ສະແດງ QR Code ແລ້ວ)',
    `ລະຫັດອໍເດີ້: ${params.orderId}`,
    `ລູກຄ້າ: ${params.customerName} (${params.customerId || '-'})`,
    `ເບີໂທ: ${params.customerPhone}`,
    `ລາຍການສິນຄ້າ: ${params.itemsSummary}`,
    `ຍອດເງິນທີ່ຕ້ອງຊຳລະ: ₭${Math.round(params.total || 0).toLocaleString('en-US')}`,
    `ເວລາ: ${timeStr}`,
  ];
  return sendGmailWebhookNotification(
    'แจ้งเตือน: ลูกค้ากำลังชำระเงิน (แสดง QR Code)',
    lines.join('\n')
  );
}

export function notifyShopApplicationWebhook(params: {
  storeName: string;
  ownerFullName: string;
  phone: string;
  province: string;
  district: string;
  village: string;
  email?: string;
  productCategoryText?: string;
}): Promise<void> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const lines = [
    'ແຈ້ງເຕືອນ: ມີຄຳຂໍສະໝັກເປີດຮ້ານຄ້າໃໝ່ເຂົ້າມາໃນລະບົບ',
    `ຊື່ຮ້ານຄ້າ: ${params.storeName}`,
    `ຊື່ເຈົ້າຂອງຮ້ານ: ${params.ownerFullName}`,
    `ເບີໂທ: ${params.phone}`,
    `ປະເພດສິນຄ້າ: ${params.productCategoryText || '-'}`,
    `ອີເມວຮ້ານ: ${params.email || '-'}`,
    `ທີ່ຕັ້ງຮ້ານ: ບ້ານ ${params.village}, ${params.district}, ${params.province}`,
    `ເວລາ: ${timeStr}`,
  ];
  return sendGmailWebhookNotification(
    'แจ้งเตือน: มีคำขอสมัครเปิดร้านค้าใหม่',
    lines.join('\n')
  );
}

export function notifyKycSubmittedWebhook(params: {
  customerName: string;
  customerId: string;
  phone: string;
  docType?: string;
}): Promise<void> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const lines = [
    'ແຈ້ງເຕືອນ: ມີຄຳຂໍຢືນຢັນຕົວຕົນ (KYC) ໃໝ່ລໍຖ້າອະນຸມັດ',
    `ຊື່ລູກຄ້າ: ${params.customerName}`,
    `ລະຫັດສະມາຊິກ: ${params.customerId}`,
    `ເບີໂທ: ${params.phone}`,
    ...(params.docType ? [`ປະເພດເອກະສານ: ${params.docType}`] : []),
    `ເວລາ: ${timeStr}`,
  ];
  return sendGmailWebhookNotification(
    'แจ้งเตือน: มีคำขอยืนยันตัวตนใหม่',
    lines.join('\n')
  );
}
