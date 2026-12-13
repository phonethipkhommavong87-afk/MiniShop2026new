import crypto from 'node:crypto';

export interface WebPushSubscriptionRecord {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface StoredPushDevice {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  customerId?: string;
  phone?: string;
  role: 'customer' | 'admin';
  userAgent?: string;
  updatedAt: number;
}

export interface WebPushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  icon?: string;
  badge?: string;
  data?: Record<string, unknown>;
}

export interface VapidKeyPair {
  publicKey: string;
  privateKey: string;
  subject: string;
}

function toBase64Url(buf: Buffer): string {
  return buf
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

/**
 * Derives a deterministic P-256 VAPID keypair from a server secret seed so
 * push subscriptions remain valid even across Vercel serverless cold starts
 * without requiring manual VAPID env setup.
 */
export function deriveDeterministicVapidKeys(
  seed: string,
  subject = 'mailto:support@minishop.la'
): VapidKeyPair {
  let attempt = 0;
  while (attempt < 16) {
    const scalar = crypto
      .createHash('sha256')
      .update(`minishop-vapid-p256-v1:${attempt}:${seed}`)
      .digest();
    try {
      const ecdh = crypto.createECDH('prime256v1');
      ecdh.setPrivateKey(scalar);
      const pubUncompressed = ecdh.getPublicKey(undefined, 'uncompressed');
      if (pubUncompressed.length === 65 && pubUncompressed[0] === 0x04) {
        return {
          publicKey: toBase64Url(pubUncompressed),
          privateKey: toBase64Url(scalar),
          subject,
        };
      }
    } catch {
      // retry next attempt if scalar >= curve order
    }
    attempt += 1;
  }
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  return {
    publicKey: toBase64Url(ecdh.getPublicKey(undefined, 'uncompressed')),
    privateKey: toBase64Url(ecdh.getPrivateKey()),
    subject,
  };
}

function createVapidPrivateKeyObject(vapid: VapidKeyPair): crypto.KeyObject {
  const pubBuf = fromBase64Url(vapid.publicKey);
  const privBuf = fromBase64Url(vapid.privateKey);
  if (pubBuf.length !== 65 || pubBuf[0] !== 0x04 || privBuf.length !== 32) {
    throw new Error('Invalid VAPID P-256 keypair');
  }
  const x = toBase64Url(pubBuf.subarray(1, 33));
  const y = toBase64Url(pubBuf.subarray(33, 65));
  const d = toBase64Url(privBuf);
  return crypto.createPrivateKey({
    key: {
      kty: 'EC',
      crv: 'P-256',
      x,
      y,
      d,
    },
    format: 'jwk',
  });
}

export function buildVapidAuthorizationHeader(
  endpoint: string,
  vapid: VapidKeyPair
): string {
  const url = new URL(endpoint);
  const audience = `${url.protocol}//${url.host}`;
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;

  const headerB64 = toBase64Url(
    Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' }), 'utf8')
  );
  const payloadB64 = toBase64Url(
    Buffer.from(
      JSON.stringify({
        aud: audience,
        exp,
        sub: vapid.subject || 'mailto:support@minishop.la',
      }),
      'utf8'
    )
  );
  const signingInput = `${headerB64}.${payloadB64}`;
  const privateKeyObj = createVapidPrivateKeyObject(vapid);
  const sig = crypto.sign('sha256', Buffer.from(signingInput, 'utf8'), {
    key: privateKeyObj,
    dsaEncoding: 'ieee-p1363',
  });
  const jwt = `${signingInput}.${toBase64Url(sig)}`;
  return `vapid t=${jwt}, k=${vapid.publicKey}`;
}

/**
 * Encrypts a push payload using RFC 8291 (aes128gcm) for Web Push.
 */
export function encryptWebPushPayload(
  subscription: Pick<WebPushSubscriptionRecord, 'keys'>,
  plaintextUtf8: string
): Buffer {
  const userPublicKey = fromBase64Url(subscription.keys.p256dh);
  const userAuthSecret = fromBase64Url(subscription.keys.auth);

  if (userPublicKey.length !== 65 || userPublicKey[0] !== 0x04) {
    throw new Error('Invalid subscriber p256dh key');
  }
  if (userAuthSecret.length !== 16) {
    throw new Error('Invalid subscriber auth secret');
  }

  const asEcdh = crypto.createECDH('prime256v1');
  asEcdh.generateKeys();
  const asPublicKey = asEcdh.getPublicKey(undefined, 'uncompressed');
  const ecdhSecret = asEcdh.computeSecret(userPublicKey);

  const salt = crypto.randomBytes(16);

  // RFC 8291 Section 3.3: IKM = HKDF(salt=auth_secret, ikm=ecdh_secret, info="WebPush: info\0" || ua_public || as_public, L=32)
  const keyInfo = Buffer.concat([
    Buffer.from('WebPush: info\0', 'utf8'),
    userPublicKey,
    asPublicKey,
  ]);
  const ikm = Buffer.from(
    crypto.hkdfSync('sha256', ecdhSecret, userAuthSecret, keyInfo, 32)
  );

  // RFC 8188 / RFC 8291 Section 3.4: CEK (16 bytes) and Nonce (12 bytes)
  const cek = Buffer.from(
    crypto.hkdfSync(
      'sha256',
      ikm,
      salt,
      Buffer.from('Content-Encoding: aes128gcm\0', 'utf8'),
      16
    )
  );
  const nonce = Buffer.from(
    crypto.hkdfSync(
      'sha256',
      ikm,
      salt,
      Buffer.from('Content-Encoding: nonce\0', 'utf8'),
      12
    )
  );

  // Record with final-record delimiter 0x02
  const plaintextBuf = Buffer.from(plaintextUtf8, 'utf8');
  const recordPlaintext = Buffer.concat([plaintextBuf, Buffer.from([0x02])]);

  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const encrypted = Buffer.concat([
    cipher.update(recordPlaintext),
    cipher.final(),
    cipher.getAuthTag(),
  ]);

  // RFC 8188 Header: salt (16) || rs (4, uint32BE = 4096) || idlen (1 = 65) || keyid (65)
  const rsBuf = Buffer.alloc(4);
  rsBuf.writeUInt32BE(4096, 0);
  const idLenBuf = Buffer.from([asPublicKey.length]);
  const header = Buffer.concat([salt, rsBuf, idLenBuf, asPublicKey]);

  return Buffer.concat([header, encrypted]);
}

export async function sendWebPushNotification(
  subscription: WebPushSubscriptionRecord,
  payload: WebPushPayload,
  vapid: VapidKeyPair
): Promise<{ ok: boolean; status: number; gone?: boolean; error?: string }> {
  try {
    const endpointUrl = new URL(subscription.endpoint);
    if (endpointUrl.protocol !== 'https:') {
      return { ok: false, status: 400, error: 'Push endpoint must use HTTPS' };
    }
    const jsonPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || '/',
      tag: payload.tag || `minishop-${Date.now()}`,
      icon: payload.icon || '/icons/icon-192x192.png',
      badge: payload.badge || '/icons/icon-192x192.png',
      data: payload.data || {},
    });

    const encryptedBody = encryptWebPushPayload(subscription, jsonPayload);
    const authorization = buildVapidAuthorizationHeader(
      subscription.endpoint,
      vapid
    );

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const resp = await fetch(subscription.endpoint, {
        method: 'POST',
        headers: {
          Authorization: authorization,
          'Content-Encoding': 'aes128gcm',
          'Content-Type': 'application/octet-stream',
          TTL: '86400',
          Urgency: 'high',
          'Content-Length': String(encryptedBody.length),
        },
        body: new Uint8Array(encryptedBody),
        signal: controller.signal,
      });

      if (resp.status === 404 || resp.status === 410) {
        return { ok: false, status: resp.status, gone: true };
      }
      if (!resp.ok) {
        const text = await resp.text().catch(() => '');
        return {
          ok: false,
          status: resp.status,
          error: text.slice(0, 200) || `HTTP ${resp.status}`,
        };
      }
      return { ok: true, status: resp.status };
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Push delivery error',
    };
  }
}
