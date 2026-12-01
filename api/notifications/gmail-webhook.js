const DEFAULT_GMAIL_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycby9yFBt07NP26lX7_iEKKSkNHfHPqx_HYCZsT9Qdu3LPPsvXP7oRRHPS5ibogH0-m09uA/exec';

function sanitizeShortString(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  if (!body || typeof body !== 'object') {
    body = {};
  }

  const cleanSubject = sanitizeShortString(body.subject, 200);
  const cleanMessage = sanitizeShortString(body.message, 4000);
  if (!cleanSubject || !cleanMessage) {
    res.status(200).json({ ok: true, forwarded: false });
    return;
  }

  const forwardPayload = {
    subject: cleanSubject,
    message: cleanMessage,
  };

  const fields = [
    ['eventType', 64],
    ['orderId', 64],
    ['customerId', 64],
    ['customerName', 120],
    ['customerPhone', 32],
    ['itemsSummary', 1000],
    ['shippingBranch', 240],
    ['paymentStatus', 64],
    ['timestamp', 64],
  ];
  for (const [key, maxLen] of fields) {
    const val = sanitizeShortString(body[key], maxLen);
    if (val) forwardPayload[key] = val;
  }
  if (typeof body.total === 'number' && Number.isFinite(body.total)) {
    forwardPayload.total = Math.max(0, Math.round(body.total));
  }

  const envUrl =
    typeof process !== 'undefined' && process.env && typeof process.env.GMAIL_WEBHOOK_URL === 'string'
      ? process.env.GMAIL_WEBHOOK_URL.trim()
      : '';
  const webhookUrl = envUrl && !envUrl.startsWith('MY_') ? envUrl : DEFAULT_GMAIL_WEBHOOK_URL;

  let forwarded = false;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const upstream = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(forwardPayload),
        redirect: 'follow',
        signal: controller.signal,
      });
      forwarded = upstream.ok;
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    forwarded = false;
  }

  res.status(200).json({ ok: true, forwarded });
}
