import { randomUUID, createHash } from 'node:crypto';
import { issueInvitation, redeemInvitation, verifyInvitation, revoke, verifyTurnstile, sessionCookie, policy } from './security.mjs';

const DAY = 86400000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function authorized(record) {return record?.authorizationConfirmed===true && !!record.expectedFirstName && firstNameKey(record.expectedFirstName)===record.expectedFirstName;}
function receiptFields(membership) {
  const result={};
  for(const key of ['unitLabel','hostLabel','address']) {
    const val=membership?.[key];
    if(typeof val==='string' && val.trim() && val.length<=240) result[key]=val.trim();
  }
  return result;
}
function sessionRecord(result,record) {
  return {...result.session, unitId:record.unitId, expectedFirstName:record.expectedFirstName,
    expiresAtSeconds:Math.ceil(result.session.expiresAt/1000),lookupDigest:createHash('sha256').update(result.sessionToken,'ascii').digest('hex')};
}

export function firstNameKey(value) {
 if(typeof value !== 'string' || value.length > 150) return null;
 const word=value.trim().split(/\s+/u)[0];
 return word && /^\p{L}[\p{L}\p{M}'’\-]*$/u.test(word) ? word.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR') : null;
}
export function matchesInvitedFirstName(invitation, verifiedFullName) { const actual=firstNameKey(verifiedFullName); return !!actual && actual===invitation?.expectedFirstName; }

// store.transaction must provide serializable transactions (or equivalent
// row locking/CAS), unique invitation IDs and atomic session creation.
// authorizeResident must verify current membership and unit permissions
// against trusted server-side data, never a browser-provided role.
export function createInvitationEngine({ store, authorizeResident, secret, guestOrigin, captcha, rateLimit, clock = Date.now }) {
  const origin = new URL(guestOrigin);
  if (origin.protocol !== 'https:' || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) throw new Error('Invalid guest origin');
  if (!Buffer.isBuffer(secret) || secret.length !== 32) throw new Error('Missing server key');
  if (!store?.transaction || typeof authorizeResident !== 'function' || typeof rateLimit !== 'function' || !captcha?.secret || !captcha?.hostname) throw new Error('Missing security dependencies');
  return {
    async create({ principal, tenantId, unitId, type, startsAt, endsAt, firstName, confirmed }) {
      const now = clock();
      const expectedFirstName=firstNameKey(firstName);
      if (!expectedFirstName || firstName.trim().split(/\s+/u).length!==1 || confirmed!==true) throw new Error('First name and authorization required');
      if (!['guest', 'visitor'].includes(type) || !Number.isSafeInteger(startsAt) || !Number.isSafeInteger(endsAt) || endsAt <= Math.max(now, startsAt) || (type === 'visitor' && endsAt - startsAt > DAY)) throw new Error('Invalid visit window');
      if (!await rateLimit({ action:'issue', principal, tenantId })) throw new Error('Unavailable');
      return store.transaction(async tx => {
        const membership = await authorizeResident({ tx, principal, tenantId, unitId });
        if (!membership?.residentId) throw new Error('Forbidden');
        const invitationId = randomUUID();
        const expiresAt = Math.min(now + policy.invitationMs, endsAt);
        const { token, record } = issueInvitation({ secret, tenantId, invitationId, expiresAt, now });
        await tx.insertInvitation({ ...record, expiresAtSeconds:Math.ceil(expiresAt/1000), unitId, residentId:membership.residentId, type, startsAt, endsAt, expectedFirstName, authorizationConfirmed:true, visit:receiptFields(membership) });
        const url = new URL('/convite', origin);
        url.hash = new URLSearchParams({ id: invitationId, token }).toString();
        return { invitationId, url: url.toString(), expiresAt, startsAt, endsAt };
      });
    },
    async validate({ invitationId, token, requestContext }) {
      if (typeof invitationId !== 'string' || !UUID.test(invitationId) || typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) return { valid: false, access_authorized: false };
      if (!await rateLimit({ action: 'validate', invitationId, requestContext })) return { valid: false, access_authorized: false };
      return store.transaction(async tx => {
        const record = await tx.lockInvitation(invitationId);
        const now = clock();
        const valid = authorized(record) && verifyInvitation({ secret, record, token, now }) && record.endsAt > now;
        return { valid, access_authorized: false };
      });
    },
    async redeem({ invitationId, token, captchaToken, requestContext }) {
      if (typeof invitationId !== 'string' || !UUID.test(invitationId) || typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
      if (!await rateLimit({action:'redeem', invitationId, requestContext})) return null;
      if (!await verifyTurnstile({ ...captcha, token:captchaToken, action:'redeem' })) return null;
      if (typeof store.redeemAtomically === 'function') {
        const result = await store.redeemAtomically(invitationId, record => {
          const now = clock();
          const transition = redeemInvitation({secret,record,token,now});
          if (!transition || !authorized(record) || record.endsAt <= now) return null;
          return {...transition,session:sessionRecord(transition,record)};
        });
        return result ? {cookie:sessionCookie(result.sessionToken,result.expiresAt,clock()),expiresAt:result.expiresAt} : null;
      }
      return store.transaction(async tx => {
        const now = clock();
        const record = await tx.lockInvitation(invitationId);
        const result = redeemInvitation({ secret, record, token, now });
        if (!result || !authorized(record) || record.endsAt <= now) return null;
        await tx.updateInvitation(result.invitation);
        await tx.insertSession(sessionRecord(result,record));
        return { cookie:sessionCookie(result.sessionToken,result.session.expiresAt,now), expiresAt:result.session.expiresAt };
      });
    },
    async cancel({ principal, invitationId }) {
      if(typeof invitationId!=='string'||!UUID.test(invitationId)||!await rateLimit({action:'cancel',principal,invitationId}))return false;
      return store.transaction(async tx => {
        const record = await tx.lockInvitation(invitationId);
        if (!record) return false;
        const membership = await authorizeResident({tx,principal,tenantId:record.tenantId,unitId:record.unitId});
        if (!membership || membership.residentId !== record.residentId) return false;
        if (record.revokedAt == null) await tx.updateInvitation(revoke(record,clock()));
        // Persist event in same transaction; consumer must revoke physical
        // credentials and confirm delivery independently.
        await tx.enqueueRevocation({tenantId:record.tenantId,invitationId});
        return true;
      });
    },
  };
}
