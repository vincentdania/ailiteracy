/**
 * A thin Paystack client. Only the server talks to Paystack, with the secret key.
 * PAYSTACK_API_BASE may point at a local mock, but only outside live mode.
 */
export type PaystackTransaction = {
  id: number;
  status: "success" | "failed" | "abandoned" | "ongoing" | "pending" | "processing" | "queued" | "reversed" | string;
  reference: string;
  /** Charged amount in kobo. Includes fees when the customer pays them. */
  amount: number;
  /** What we asked for at initialisation, when Paystack reports it. */
  requested_amount?: number;
  currency: string;
  paid_at?: string | null;
  channel?: string | null;
  gateway_response?: string | null;
  metadata?: unknown;
};

export class PaystackError extends Error {
  constructor(message: string, readonly transient: boolean) { super(message); }
}

export function paystackConfigured() {
  return Boolean(process.env.PAYSTACK_SECRET_KEY);
}

function apiBase() {
  const override = process.env.PAYSTACK_API_BASE;
  if (override && process.env.INTEGRATION_MODE !== "live") return override.replace(/\/$/, "");
  return "https://api.paystack.co";
}

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new PaystackError("Paystack is not configured", false);
  return key;
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBase()}${path}`, {
      ...init,
      headers: { authorization: `Bearer ${secretKey()}`, "content-type": "application/json", ...init.headers },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    throw new PaystackError(`Paystack request failed: ${error instanceof Error ? error.message : String(error)}`, true);
  }
  const body = (await response.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!response.ok || !body?.status || body.data === undefined) {
    throw new PaystackError(`Paystack ${path.split("/")[2] ?? "call"} failed: ${body?.message ?? response.status}`, response.status >= 500 || response.status === 429);
  }
  return body.data;
}

export async function initializeTransaction(input: { email: string; amountKobo: number; reference: string; callbackUrl: string; metadata: Record<string, string> }) {
  return call<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: { ...input.metadata, cancel_action: input.callbackUrl },
    }),
  });
}

export async function verifyTransaction(reference: string) {
  return call<PaystackTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
}
