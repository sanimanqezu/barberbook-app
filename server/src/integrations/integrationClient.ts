/**
 * Reuses the portfolio-api's email (Brevo) and payment (Paystack) modules
 * through its secured integration bridge. When the bridge is not configured
 * (INTEGRATION_URL / INTEGRATION_API_KEY unset), it falls back to a dev stub:
 * emails are logged to the console and payments are simulated, so BarberBook
 * runs end-to-end without the Spring monolith running.
 */

const INTEGRATION_URL = process.env.INTEGRATION_URL || '';
const INTEGRATION_API_KEY = process.env.INTEGRATION_API_KEY || '';
const CURRENCY = process.env.CURRENCY || 'ZAR';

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

/** Send an email via the bridge (-> portfolio-api EmailService), or log it in stub mode. */
export const sendEmail = async (msg: EmailMessage): Promise<void> => {
  if (isStub()) {
    console.log(`\n📧 [stub email] to: ${msg.to}\n   subject: ${msg.subject}\n   ${msg.text || stripHtml(msg.html)}\n`);
    return;
  }
  const res = await fetch(`${INTEGRATION_URL}/integrations/email`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(msg),
  });
  if (!res.ok) throw new Error(`Email bridge failed: ${res.status} ${await safeText(res)}`);
};

/** Start a Paystack checkout via the bridge, or simulate one in stub mode. */
export const initializePayment = async (args: {
  email: string;
  amount: number;
  callbackUrl: string;
  metadata?: Record<string, string>;
}): Promise<InitializeResult> => {
  if (isStub()) {
    const reference = 'STUB-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    return { authorizationUrl: null, reference, stub: true };
  }
  const res = await fetch(`${INTEGRATION_URL}/integrations/payments/initialize`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ ...args, currency: CURRENCY }),
  });
  if (!res.ok) throw new Error(`Payment bridge failed: ${res.status} ${await safeText(res)}`);
  const data = (await res.json()) as { authorizationUrl: string; reference: string };
  return { authorizationUrl: data.authorizationUrl, reference: data.reference, stub: false };
};

/** Verify a payment via the bridge, or honour the stub result. */
export const verifyPayment = async (
  reference: string,
  stubPaid = true
): Promise<VerifyResult> => {
  if (isStub()) {
    return { paid: stubPaid, reference };
  }
  const res = await fetch(
    `${INTEGRATION_URL}/integrations/payments/verify/${encodeURIComponent(reference)}`,
    { headers: headers() }
  );
  if (!res.ok) throw new Error(`Verify bridge failed: ${res.status} ${await safeText(res)}`);
  const data = (await res.json()) as { paid: boolean; reference: string };
  return { paid: data.paid, reference: data.reference ?? reference };
};

const stripHtml = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const safeText = async (res: Response) => {
  try {
    return await res.text();
  } catch {
    return '';
  }
};
