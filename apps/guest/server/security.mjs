import {
  randomBytes, randomInt, createHmac, timingSafeEqual,
  createCipheriv, createDecipheriv,
} from 'node:crypto';

export const policy = Object.freeze({
  invitationMs: 24 * 60 * 60_000,
  sessionMs: 30 * 60_000,
  otpMs: 5 * 60_000,
  otpCooldownMs: 60_000,
  otpMaxSends: 3,
  otpMaxAttempts: 5,
});

const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const hexPattern = /^[a-f0-9]{64}$/;
function key(value) {
  if (!Buffer.isBuffer(value) || value.length !== 32) throw new Error('Expected a 32-byte server key');
  return value;
}
function digest(secret, purpose, ...fields) {
  return createHmac('sha256', key(secret))
    .update(JSON.stringify([purpose, ...fields])).digest('hex');
}
function equal(a, b) {
  return typeof a === 'string' && typeof b === 'string'
    && hexPattern.test(a) && hexPattern.test(b)
    && timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}
function randomToken() { return randomBytes(32).toString('base64url'); }
function validToken(token) { return typeof token === 'string' && tokenPattern.test(token); }
function live(record, now) {
  return !!record && Number.isSafeInteger(record.expiresAt) && record.expiresAt > now
    && record.revokedAt == null;
}

// Only digests go into the database. All state transitions below must run in a
// single transaction with a row lock or compare-and-swap in the calling store.
export function issueInvitation({ secret, tenantId, invitationId, expiresAt, now = Date.now() }) {
  if (!tenantId || !invitationId || !Number.isSafeInteger(expiresAt)
    || expiresAt <= now || expiresAt > now + policy.invitationMs) throw new Error('Invalid invitation');
  const token = randomToken();
  return { token, record: { tenantId, invitationId, expiresAt, usedAt: null, revokedAt: null,
    digest: digest(secret, 'invitation', tenantId, invitationId, token) } };
}
export function verifyInvitation({ secret, record, token, now = Date.now() }) {
  return live(record, now) && record.usedAt == null && validToken(token)
    && equal(record.digest, digest(secret, 'invitation', record.tenantId, record.invitationId, token));
}
export function redeemInvitation({ secret, record, token, now = Date.now() }) {
  if (!verifyInvitation({ secret, record, token, now })) return null;
  const sessionToken = randomToken();
  return {
    invitation: { ...record, usedAt: now },
    sessionToken,
    session: {
      tenantId: record.tenantId, invitationId: record.invitationId,
      expiresAt: Math.min(record.expiresAt, now + policy.sessionMs), revokedAt: null,
      digest: digest(secret, 'session', record.tenantId, record.invitationId, sessionToken),
    },
  };
}
export function verifySession({ secret, session, invitation, token, now = Date.now() }) {
  return live(session, now) && live(invitation, now) && invitation.usedAt != null
    && session.tenantId === invitation.tenantId && session.invitationId === invitation.invitationId
    && validToken(token) && equal(session.digest,
      digest(secret, 'session', session.tenantId, session.invitationId, token));
}
export function revoke(record, now = Date.now()) { return { ...record, revokedAt: now }; }

export function sessionCookie(token, expiresAt, now = Date.now()) {
  if (!validToken(token) || !Number.isSafeInteger(expiresAt) || expiresAt <= now) throw new Error('Invalid session');
  const maxAge = Math.min(Math.floor((expiresAt - now) / 1000), policy.sessionMs / 1000);
  return '__Host-nous_guest=' + token + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + maxAge;
}
export const clearSessionCookie = '__Host-nous_guest=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0';

export function normalizeEmail(value) {
  if (typeof value !== 'string') throw new Error('Invalid email');
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Invalid email');
  return email;
}
export function issueOtp({ secret, session, email, previous = null, now = Date.now() }) {
  if (!live(session, now)) throw new Error('Session expired');
  email = normalizeEmail(email);
  if (previous && (previous.sessionDigest !== session.digest || previous.tenantId !== session.tenantId
    || previous.invitationId !== session.invitationId)) throw new Error('Wrong OTP scope');
  // Keep cumulative limits even if a user changes the address or resends.
  if (previous && (previous.verifiedAt != null || previous.attempts >= policy.otpMaxAttempts
    || previous.sends >= policy.otpMaxSends || now < previous.sentAt + policy.otpCooldownMs)) {
    throw new Error('OTP unavailable');
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const nonce = randomToken();
  const record = {
    tenantId: session.tenantId, invitationId: session.invitationId, sessionDigest: session.digest,
    emailDigest: digest(secret, 'email', session.tenantId, session.invitationId, email),
    nonce, sentAt: now, expiresAt: Math.min(now + policy.otpMs, session.expiresAt),
    sends: (previous?.sends ?? 0) + 1, attempts: previous?.attempts ?? 0, verifiedAt: null,
  };
  record.digest = digest(secret, 'otp', record.tenantId, record.invitationId, record.sessionDigest, record.emailDigest, nonce, code);
  return { code, email, record }; // code/email go only to the server-side mail adapter, never to the browser or logs
}
export function verifyOtp({ secret, session, record, email, code, now = Date.now() }) {
  if (!live(session, now) || !live(record, now) || record.verifiedAt != null
    || record.attempts >= policy.otpMaxAttempts || record.sessionDigest !== session.digest
    || record.tenantId !== session.tenantId || record.invitationId !== session.invitationId) return { ok: false, record };
  const next = { ...record, attempts: record.attempts + 1 };
  let emailHash;
  try { emailHash = digest(secret, 'email', session.tenantId, session.invitationId, normalizeEmail(email)); } catch { return { ok: false, record: next }; }
  const ok = typeof code === 'string' && /^\d{6}$/.test(code) && equal(record.emailDigest, emailHash)
    && equal(record.digest, digest(secret, 'otp', record.tenantId, record.invitationId, record.sessionDigest, emailHash, record.nonce, code));
  if (ok) next.verifiedAt = now;
  return { ok, record: next };
}

// Fixed-window primitive. Persist atomically by scope (tenant, route, IP digest,
// invitation/session digest). A process-local map is not a production limiter.
export function rateKey(secret, tenantId, route, subject) {
  return digest(secret, 'rate', tenantId, route, subject);
}
export function consumeRateLimit({ record, limit, windowMs, now = Date.now() }) {
  if (!Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(windowMs) || windowMs < 1) throw new Error('Invalid rate policy');
  const next = !record || now >= record.resetAt ? { count: 0, resetAt: now + windowMs } : { ...record };
  if (next.count >= limit) return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((next.resetAt - now) / 1000)), record: next };
  next.count++;
  return { allowed: true, retryAfterSeconds: 0, record: next };
}

// Cloudflare response must be verified on the server; failure or timeout denies.
export async function verifyTurnstile({ secret, token, hostname, action, fetcher = globalThis.fetch }) {
  if (!secret || !hostname || !action || typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const response = await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return false;
    const result = await response.json();
    return result.success === true && result.hostname === hostname && result.action === action;
  } catch { return false; }
}

// AES-256-GCM; use a separate encryption key managed by KMS/secret store.
// AAD binds ciphertext to its tenant, record and field; never reuse an IV.
function aad(scope) {
  if (!scope?.tenantId || !scope.recordId || !scope.field) throw new Error('Invalid encryption scope');
  return Buffer.from(JSON.stringify([scope.tenantId, scope.recordId, scope.field]));
}
export function encryptSensitive({ secret, plaintext, scope, keyId }) {
  if (!keyId || typeof plaintext !== 'string') throw new Error('Invalid encryption input');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(secret), iv);
  cipher.setAAD(aad(scope));
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return { v: 1, keyId, iv: iv.toString('base64url'), tag: cipher.getAuthTag().toString('base64url'), ciphertext: ciphertext.toString('base64url') };
}
export function decryptSensitive({ secret, payload, scope }) {
  if (payload.v !== 1) throw new Error('Unknown ciphertext version');
  const iv = Buffer.from(payload.iv, 'base64url'), tag = Buffer.from(payload.tag, 'base64url');
  if (iv.length !== 12 || tag.length !== 16) throw new Error('Invalid ciphertext');
  const decipher = createDecipheriv('aes-256-gcm', key(secret), iv);
  decipher.setAAD(aad(scope)); decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(Buffer.from(payload.ciphertext, 'base64url')), decipher.final()]).toString('utf8');
}

// Inputs MUST be trusted, persisted server records, not browser flags.
// A successful decision allows provisioning to be requested, not a door unlock.
export function eligibleForProvisioning({ invitation, email, liveness, identity, permission, now = Date.now() }) {
  if (!live(invitation, now) || invitation.usedAt == null || !permission
    || !Number.isSafeInteger(permission.startsAt) || !Number.isSafeInteger(permission.endsAt)
    || permission.startsAt >= permission.endsAt || permission.endsAt <= now || permission.revokedAt != null) return false;
  const records = [email, liveness, identity, permission];
  return records.every(r => r && r.tenantId === invitation.tenantId && r.invitationId === invitation.invitationId)
    && email.verifiedAt != null && liveness.provider === 'aws' && liveness.status === 'approved'
    && identity.provider === 'datax' && identity.status === 'approved'
    && live(email, now) && live(liveness, now) && live(identity, now);
}
export function auditEvent({ type, tenantId, invitationId, outcome, now = Date.now() }) {
  const allowed = ['invite.redeemed', 'otp.sent', 'otp.verified', 'otp.denied', 'liveness.completed', 'identity.completed', 'access.revoked', 'credential.provisioned', 'rate.denied'];
  if (!allowed.includes(type) || !tenantId || !invitationId || !['success','denied','error'].includes(outcome)) throw new Error('Invalid audit event');
  return { type, tenantId, invitationId, outcome, timestamp: new Date(now).toISOString() };
}
