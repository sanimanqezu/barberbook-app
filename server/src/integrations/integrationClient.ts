/**
 * Reuses the portfolio-api's email (Brevo) and payment (Paystack) modules
 * through its secured integration bridge.
 *
 * Two layers of safety so BarberBook always stays up:
 *  1. If the bridge is not configured (INTEGRATION_URL / INTEGRATION_API_KEY
 *     unset) it runs in dev-stub mode: emails log to the console, payments are
 *     simulated.
 *  2. If the bridge IS configured but portfolio-api is down, slow or errors,
 *     each call quietly falls back to the same stub behaviour instead of
 *     throwing, so a customer can still book. Set INTEGRATION_STRICT=true to
 *     turn that off and surface bridge errors instead.
 */

const INTEGRATION_URL = process.env.INTEGRATION_URL || '';
const INTEGRATION_API_KEY = process.env.INTEGRATION_API_KEY || '';
const CURRENCY = process.env.CURRENCY || 'ZAR';
const STRICT = (process.env.INTEGRATION_STRICT || '').toLowerCase() === 'true';
const TIMEOUT_MS = Number(process.env.INTEGRATION_TIMEOUT_MS || 8000);

/**
 * Whether simulated ("stub") payments may ever be treated as paid. This is a
 * server-side decision only — it can NEVER be flipped by a client request body.
 * It is on only outside production AND when ALLOW_PAYMENT_STUB is explicitly
 * "true". In production a payment is "paid" only when the real provider
 * (Paystack via the portfolio-api bridge) confirms it.
 */
export const PAYMENT_STUB_ALLOWED =
  process.env.NODE_ENV !== 'production' &&
  (process.env.ALLOW_PAYMENT_STUB || '').toLowerCase() === 'true';

/** True when no bridge is configured at all (pure dev-stub mode). */
export const isStub = (): boolean => !INTEGRATION_URL || !INTEGRATION_API_KEY;

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface InitializeResult {
  authorizationUrl: string | null;
  reference: string;
  stub: boolean;
}

export interface VerifyResult {
  paid: boolean;
  reference: string;
}

const headers = () => ({
  'Content-Type': 'application/json',
  'X-API-Key': INTEGRATION_API_KEY,
});

/** fetch with a timeout, so a hung portfolio-api can't stall a booking. */
const bridgeFetch = async (path: string, init: RequestInit): Promise<Response> => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await fetch(`${INTEGRATION_URL}${path}`, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
};

const stubReference = () =>
  'STUB-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

const logStubEmail = (msg: EmailMessage, reason?: string) =>
  console.log(
    `\n📧 [stub email${reason ? ` - ${reason}` : ''}] to: ${msg.to}\n` +
    `   subject: ${msg.subject}\n   ${msg.text || stripHtml(msg.html)}\n`
  );

/** Send an email via the bridge (-> portfolio-api EmailService); stub/fall back otherwise. */
export const sendEmail = async (msg: EmailMessage): Promise<void> => {
  if (isStub()) {
    logStubEmail(msg);
    return;
  }
  try {
    const res = await bridgeFetch('/integrations/email', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(msg),
    });
    if (!res.ok) throw new Error(`Email bridge failed: ${res.status} ${await safeText(res)}`);
  } catch (err) {
    if (STRICT) throw err;
    console.warn(`⚠️  Email bridge unavailable - logging instead (${errMsg(err)})`);
    logStubEmail(msg, 'bridge down');
  }
};

/** Start a Paystack checkout via the bridge; simulate one if stub or bridge is down. */
export const initializePayment = async (args: {
  email: string;
  amount: number;
  callbackUrl: string;
  metadata?: Record<string, string>;
}): Promise<InitializeResult> => {
  if (isStub()) {
    return { authorizationUrl: null, reference: stubReference(), stub: true };
  }
  try {
    const res = await bridgeFetch('/integrations/payments/initialize', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ ...args, currency: CURRENCY }),
    });
    if (!res.ok) throw new Error(`Payment bridge failed: ${res.status} ${await safeText(res)}`);
    const data = (await res.json()) as { authorizationUrl: string; reference: string };
    return { authorizationUrl: data.authorizationUrl, reference: data.reference, stub: false };
  } catch (err) {
    if (STRICT) throw err;
    console.warn(`⚠️  Payment bridge unavailable - simulating payment (${errMsg(err)})`);
    return { authorizationUrl: null, reference: stubReference(), stub: true };
  }
};

/**
 * Verify a payment with the provider. The "paid" result is decided ENTIRELY
 * server-side — never from a client-sent flag. Simulated references and
 * bridge-down fallbacks only count as paid when PAYMENT_STUB_ALLOWED is set
 * (dev only), so production always requires a real provider confirmation.
 */
export const verifyPayment = async (reference: string): Promise<VerifyResult> => {
  if (isStub() || reference.startsWith('STUB-')) {
    // No real provider in play — trust the simulated result only in dev.
    return { paid: PAYMENT_STUB_ALLOWED, reference };
  }
  try {
    const res = await bridgeFetch(
      `/integrations/payments/verify/${encodeURIComponent(reference)}`,
      { headers: headers() }
    );
    if (!res.ok) throw new Error(`Verify bridge failed: ${res.status} ${await safeText(res)}`);
    const data = (await res.json()) as { paid: boolean; reference: string };
    return { paid: data.paid, reference: data.reference ?? reference };
  } catch (err) {
    if (STRICT) throw err;
    // Bridge down: do NOT auto-confirm a real payment in production.
    console.warn(`⚠️  Verify bridge unavailable - cannot confirm payment (${errMsg(err)})`);
    return { paid: PAYMENT_STUB_ALLOWED, reference };
  }
};

const stripHtml = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const errMsg = (err: unknown) => (err instanceof Error ? err.message : String(err));
const safeText = async (res: Response) => {
  try {
    return await res.text();
  } catch {
    return '';
  }
};
