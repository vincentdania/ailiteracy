import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { verifyPaystackSignature } from "@/lib/payments/signatures";
import { PaystackError } from "@/lib/payments/paystack";
import { verifyAndApply } from "@/lib/payments/orders";

export const dynamic = "force-dynamic";

type PaystackEvent = { event?: string; data?: { id?: number | string; reference?: string; status?: string } };

const FINAL_OUTCOMES = new Set(["granted", "already_paid", "failed", "abandoned", "mismatch", "unknown_order", "ignored"]);

/**
 * Paystack webhook. The body is trusted only after the HMAC-SHA512 signature
 * check, and even then only the reference is used: the payment itself is
 * re-verified with Paystack's API before anything changes.
 * 2xx tells Paystack to stop; 5xx asks it to retry later.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signatureValid = verifyPaystackSignature(raw, request.headers.get("x-paystack-signature"), process.env.PAYSTACK_SECRET_KEY ?? "");
  if (!signatureValid) return Response.json({ error: "Invalid signature" }, { status: 401 });

  let event: PaystackEvent;
  try { event = JSON.parse(raw) as PaystackEvent; }
  catch { return Response.json({ error: "Invalid payload" }, { status: 400 }); }

  const eventType = String(event.event ?? "unknown").slice(0, 60);
  const reference = typeof event.data?.reference === "string" ? event.data.reference.slice(0, 120) : null;
  const dedupeKey = `${eventType}:${event.data?.id ?? createHash("sha256").update(raw).digest("hex")}`;

  const existing = await db.paymentEvent.findUnique({ where: { dedupeKey } });
  if (existing && FINAL_OUTCOMES.has(existing.outcome)) return Response.json({ received: true, duplicate: true });

  const order = reference ? await db.order.findUnique({ where: { reference }, select: { id: true } }) : null;
  const record = existing ?? await db.paymentEvent.create({
    data: { dedupeKey, eventType, reference, orderId: order?.id ?? null, signatureValid, outcome: "received", payload: JSON.parse(raw) as Prisma.InputJsonValue },
  }).catch(async () => db.paymentEvent.findUniqueOrThrow({ where: { dedupeKey } }));

  if (eventType !== "charge.success" || !reference) {
    await db.paymentEvent.update({ where: { id: record.id }, data: { outcome: "ignored" } });
    return Response.json({ received: true });
  }
  if (!order) {
    // Not one of ours (for example an order from the previous Academy). Acknowledge so Paystack stops retrying.
    await db.paymentEvent.update({ where: { id: record.id }, data: { outcome: "unknown_order" } });
    return Response.json({ received: true });
  }

  try {
    const { outcome } = await verifyAndApply(reference);
    await db.paymentEvent.update({ where: { id: record.id }, data: { outcome, error: null } });
    if (outcome === "pending") return Response.json({ error: "Payment not final yet" }, { status: 503 });
    return Response.json({ received: true, outcome });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Paystack webhook processing failed", reference, message);
    await db.paymentEvent.update({ where: { id: record.id }, data: { outcome: "error", error: message.slice(0, 500) } });
    const transient = !(error instanceof PaystackError) || error.transient;
    return Response.json({ error: "Processing failed" }, { status: transient ? 503 : 500 });
  }
}
