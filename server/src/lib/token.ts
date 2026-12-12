import crypto from 'crypto';

/**
 * Tiny stateless bearer token (HMAC-signed `clientId.expiry`). This is deliberately
 * lightweight — it pairs with the low-security "last 5 digits of phone" login the
 * barbershop asked for, not a high-assurance account system.
 */
// Required at startup — NO hardcoded fallback. TOKEN_SECRET is the canonical
// name; AUTH_SECRET is still accepted for backward compatibility. If neither is
// set the process must not start with a guessable signing key.
const SECRET = process.env.TOKEN_SECRET || process.env.AUTH_SECRET;
if (!SECRET) {
  throw new Error(
    'TOKEN_SECRET is not set. Set TOKEN_SECRET in the environment — there is no default signing secret.'
  );
}
const TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const sign = (payload: string): string =>
  crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');

export const issueToken = (clientId: string): string => {
  const payload = `${clientId}.${Date.now() + TTL_MS}`;
  return `${Buffer.from(payload).toString('base64url')}.${sign(payload)}`;
};

export const verifyToken = (token: string): string | null => {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const payload = Buffer.from(body, 'base64url').toString('utf8');
  const expected = sign(payload);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  // Staff tokens carry a prefix — reject them from the customer path.
  if (payload.startsWith('staff:')) return null;
  const [clientId, expiry] = payload.split('.');
  if (!clientId || !expiry || Date.now() > Number(expiry)) return null;
  return clientId;
};

/**
 * Staff (barber) token — same signing, but the payload is prefixed with
 * `staff:` so it can never be mistaken for a customer token, and vice versa.
 * Carried in the `X-Staff-Token` header, not the customer Authorization bearer.
 */
export const issueStaffToken = (barberId: string): string => {
  const payload = `staff:${barberId}.${Date.now() + TTL_MS}`;
  return `${Buffer.from(payload).toString('base64url')}.${sign(payload)}`;
};

export const verifyStaffToken = (token: string): string | null => {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const payload = Buffer.from(body, 'base64url').toString('utf8');
  const expected = sign(payload);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (!payload.startsWith('staff:')) return null;
  const [barberId, expiry] = payload.slice('staff:'.length).split('.');
  if (!barberId || !expiry || Date.now() > Number(expiry)) return null;
  return barberId;
};
