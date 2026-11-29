import { AppLanguage } from '../types/shop';

export interface CheckPhoneResponse {
  exists: boolean;
  e164Phone: string;
  canonicalPhone: string;
  error?: string;
}

export interface SendWhatsAppOtpResponse {
  ok: boolean;
  e164Phone: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
  error?: string;
  code?: string;
}

export interface VerifyWhatsAppOtpResponse {
  ok: boolean;
  verified: boolean;
  e164Phone: string;
  verificationToken?: string;
  error?: string;
}

export async function checkPhoneAvailabilityOnServer(
  phone: string
): Promise<CheckPhoneResponse> {
  const resp = await fetch('/api/otp/check-phone', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone }),
  });
  const data = (await resp.json().catch(() => ({}))) as Partial<CheckPhoneResponse>;
  if (!resp.ok) {
    throw new Error(data.error || 'Failed to check phone availability');
  }
  return {
    exists: Boolean(data.exists),
    e164Phone: data.e164Phone || '',
    canonicalPhone: data.canonicalPhone || '',
  };
}

export async function sendWhatsAppRegistrationOtp(
  phone: string,
  language: AppLanguage = 'lo'
): Promise<SendWhatsAppOtpResponse> {
  const resp = await fetch('/api/otp/whatsapp/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, language }),
  });
  const data = (await resp.json().catch(() => ({}))) as Partial<SendWhatsAppOtpResponse>;
  if (!resp.ok || !data.ok) {
    const err = new Error(
      data.error ||
        (language === 'th'
          ? 'ไม่สามารถส่งรหัส OTP ทาง WhatsApp ได้ กรุณาลองใหม่'
          : 'ບໍ່ສາມາດສົ່ງລະຫັດ OTP ທາງ WhatsApp ໄດ້ ກະລຸນາລອງໃໝ່')
    ) as Error & { code?: string };
    if (data.code) err.code = data.code;
    throw err;
  }
  return {
    ok: true,
    e164Phone: data.e164Phone || '',
    expiresInSeconds: data.expiresInSeconds || 300,
    cooldownSeconds: data.cooldownSeconds || 60,
  };
}

export async function verifyWhatsAppRegistrationOtp(
  phone: string,
  code: string,
  language: AppLanguage = 'lo'
): Promise<VerifyWhatsAppOtpResponse> {
  const resp = await fetch('/api/otp/whatsapp/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, code, language }),
  });
  const data = (await resp.json().catch(() => ({}))) as Partial<VerifyWhatsAppOtpResponse>;
  if (!resp.ok || !data.verified) {
    throw new Error(
      data.error ||
        (language === 'th'
          ? 'รหัส OTP ไม่ถูกต้องหรือหมดอายุแล้ว'
          : 'ລະຫັດ OTP ບໍ່ຖືກຕ້ອງ ຫຼື ໝົດອາຍຸແລ້ວ')
    );
  }
  return {
    ok: true,
    verified: true,
    e164Phone: data.e164Phone || '',
    verificationToken: data.verificationToken,
  };
}
