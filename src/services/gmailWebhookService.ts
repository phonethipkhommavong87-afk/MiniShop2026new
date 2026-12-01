export const GMAIL_WEBHOOK_ENDPOINT = '/api/notifications/gmail-webhook';

export interface GmailWebhookPayload {
  subject: string;
  message: string;
  eventType?: string;
  orderId?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  itemsSummary?: string;
  shippingBranch?: string;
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
    'ແຈ້ງເຕືອນ: ລູກຄ້າກົດຕິດຕໍ່ສູນບໍລິການ (Customer Support)',
    `ຊື່ລູກຄ້າ: ${params.customerName || 'ລູກຄ້າທົ່ວໄປ'}`,
    `ລະຫັດສະມາຊິກ: ${params.customerId || '-'}`,
    `ເບີໂທລະສັບ: ${params.phone || '-'}`,
    `ຫົວຂໍ້ທີ່ເລືອກ: ${params.topic || 'ເປີດໜ້າຕິດຕໍ່ສູນບໍລິການ'}`,
    `ເວລາ: ${timeStr}`,
  ];
  return sendGmailWebhookNotification(
    'แจ้งเตือน: ลูกค้าติดต่อศูนย์บริการ',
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
}): Promise<boolean> {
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
    `แจ้งเตือน: ลูกค้ากำลังชำระเงิน #${params.orderId}`,
    lines.join('\n'),
    {
      eventType: 'qr_payment_opened',
      orderId: params.orderId,
      customerId: params.customerId,
      customerName: params.customerName,
      customerPhone: params.customerPhone,
      itemsSummary: params.itemsSummary,
      total: params.total,
      paymentStatus: 'รอชำระเงิน',
      timestamp: timeStr,
    }
  );
}

export function notifyNewOrderWebhook(params: {
  orderId: string;
  itemsSummary: string;
  total: number;
  customerName: string;
  customerId?: string;
  customerPhone: string;
  shippingBranch?: string;
  paymentMethodLabel?: string;
  paymentStatus?: string;
  isGameTopUp?: boolean;
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const lines = [
    params.isGameTopUp
      ? 'ແຈ້ງເຕືອນ: ມີອໍເດີ້ເຕີມເກມໃໝ່ເຂົ້າມາໃນລະບົບ Mini Shop'
      : 'ແຈ້ງເຕືອນ: ມີຄຳສັ່ງຊື້ໃໝ່ເຂົ້າມາໃນລະບົບ Mini Shop',
    `ລະຫັດອໍເດີ້: ${params.orderId}`,
    `ລູກຄ້າ: ${params.customerName} (${params.customerId || '-'})`,
    `ເບີໂທ: ${params.customerPhone}`,
    `ລາຍການສິນຄ້າ: ${params.itemsSummary}`,
    `ຍອດລວມ: ₭${Math.round(params.total || 0).toLocaleString('en-US')}`,
    ...(params.shippingBranch ? [`ຂົນສົ່ງ/ປາຍທາງ: ${params.shippingBranch}`] : []),
    ...(params.paymentMethodLabel ? [`ຊ່ອງທາງຊຳລະ: ${params.paymentMethodLabel}`] : []),
    ...(params.paymentStatus ? [`ສະຖານະ: ${params.paymentStatus}`] : []),
    `ເວລາ: ${timeStr}`,
  ];
  return sendGmailWebhookNotification(
    params.isGameTopUp
      ? `แจ้งเตือน: ออเดอร์เติมเกมใหม่ #${params.orderId}`
      : `แจ้งเตือน: คำสั่งซื้อใหม่ #${params.orderId}`,
    lines.join('\n'),
    {
      eventType: params.isGameTopUp ? 'new_game_topup_order' : 'new_order',
      orderId: params.orderId,
      customerId: params.customerId,
      customerName: params.customerName,
      customerPhone: params.customerPhone,
      itemsSummary: params.itemsSummary,
      shippingBranch: params.shippingBranch,
      total: params.total,
      paymentStatus: params.paymentStatus,
      timestamp: timeStr,
    }
  );
}

export function notifyPaymentSlipUploadedWebhook(params: {
  orderId: string;
  itemsSummary: string;
  total: number;
  customerName: string;
  customerId?: string;
  customerPhone: string;
  slipNote?: string;
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const lines = [
    'ແຈ້ງເຕືອນ: ລູກຄ້າແນບສະລິບໂອນເງິນແລ້ວ (ລໍຖ້າແອັດມິນກວດສອບ)',
    `ລະຫັດອໍເດີ້: ${params.orderId}`,
    `ລູກຄ້າ: ${params.customerName} (${params.customerId || '-'})`,
    `ເບີໂທ: ${params.customerPhone}`,
    `ລາຍການສິນຄ້າ: ${params.itemsSummary}`,
    `ຍອດໂອນ: ₭${Math.round(params.total || 0).toLocaleString('en-US')}`,
    ...(params.slipNote ? [`ໝາຍເຫດສະລິບ: ${params.slipNote}`] : []),
    `ເວລາ: ${timeStr}`,
  ];
  return sendGmailWebhookNotification(
    `แจ้งเตือน: ลูกค้าแนบสลิปโอนเงินแล้ว #${params.orderId}`,
    lines.join('\n'),
    {
      eventType: 'payment_slip_uploaded',
      orderId: params.orderId,
      customerId: params.customerId,
      customerName: params.customerName,
      customerPhone: params.customerPhone,
      itemsSummary: params.itemsSummary,
      total: params.total,
      paymentStatus: 'แนบสลิปแล้ว (รอตรวจสอบ)',
      timestamp: timeStr,
    }
  );
}

export function notifyNewCustomerRegisteredWebhook(params: {
  customerId: string;
  fullName: string;
  phone: string;
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const lines = [
    'ແຈ້ງເຕືອນ: ມີສະມາຊິກໃໝ່ລົງທະບຽນໃນ Mini Shop',
    `ຊື່ສະມາຊິກ: ${params.fullName}`,
    `ລະຫັດສະມາຊິກ: ${params.customerId}`,
    `ເບີໂທລະສັບ: ${params.phone}`,
    `ເວລາລົງທະບຽນ: ${timeStr}`,
  ];
  return sendGmailWebhookNotification(
    `แจ้งเตือน: สมาชิกใหม่ลงทะเบียน (${params.customerId})`,
    lines.join('\n'),
    {
      eventType: 'customer_registered',
      customerId: params.customerId,
      customerName: params.fullName,
      customerPhone: params.phone,
      timestamp: timeStr,
    }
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
}): Promise<boolean> {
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
    `แจ้งเตือน: มีคำขอสมัครเปิดร้านค้าใหม่ (${params.storeName})`,
    lines.join('\n'),
    {
      eventType: 'shop_application',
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
    'ແຈ້ງເຕືອນ: ມີຄຳຂໍຢືນຢັນຕົວຕົນ (KYC) ໃໝ່ລໍຖ້າອະນຸມັດ',
    `ຊື່ລູກຄ້າ: ${params.customerName}`,
    `ລະຫັດສະມາຊິກ: ${params.customerId}`,
    `ເບີໂທ: ${params.phone}`,
    ...(params.docType ? [`ປະເພດເອກະສານ: ${params.docType}`] : []),
    `ເວລາ: ${timeStr}`,
  ];
  return sendGmailWebhookNotification(
    `แจ้งเตือน: มีคำขอยืนยันตัวตน KYC ใหม่ (${params.customerId})`,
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
