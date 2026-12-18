import { randomBytes } from "node:crypto";
import { Prisma, type Order } from "@prisma/client";
import { db } from "@/lib/db";
import { formatNaira } from "@/lib/money";
import { quoteCourse } from "@/lib/pricing";
import { getSetting } from "@/lib/settings";
import { sendTemplatedEmail } from "@/lib/email/send";
import { formatDateTimeWat } from "@/lib/time";
import { siteUrl } from "@/lib/utils";
import { initializeTransaction, verifyTransaction, type PaystackTransaction } from "@/lib/payments/paystack";

/** Our own unguessable reference, e.g. LH-20261214-7K3M9QPD2X. */
export function newReference(now = new Date()) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(10);
  const suffix = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
  return `LH-${now.toISOString().slice(0, 10).replace(/-/g, "")}-${suffix}`;
}

export type CheckoutResult =
  | { kind: "redirect"; url: string; reference: string }
  | { kind: "enrolled" }
  | { kind: "error"; message: string };

/**
 * Starts a payment: prices the order on the server, stores it as PENDING and asks
 * Paystack for a checkout page. Nothing here grants access.
 */
export async function startCheckout(user: { id: string; email: string }, courseId: string, code?: string | null): Promise<CheckoutResult> {
  const course = await db.course.findUnique({ where: { id: courseId } });
  if (!course?.isPublished) return { kind: "error", message: "This course is not open for enrolment yet." };
  const enrolled = await db.enrollment.findFirst({ where: { userId: user.id, courseId, status: "ACTIVE" } });
  if (enrolled) return { kind: "enrolled" };

  const quote = await quoteCourse(course, code);
  if (code && quote.codeError && !quote.discount) return { kind: "error", message: quote.codeError };

  const reference = newReference();
  const order = await db.order.create({
    data: {
      userId: user.id,
      courseId,
      reference,
      listPriceKobo: quote.listPriceKobo,
      discountKobo: quote.discountKobo,
      amountKobo: quote.amountKobo,
      discountId: quote.discount?.id ?? null,
      discountCode: quote.discount?.code ?? null,
    },
  });

  // A full discount needs no payment; it is completed by the same idempotent path.
  if (order.amountKobo === 0) {
    await completeOrder(order, { provider: "free", providerTxnId: null, channel: "discount", paidAt: new Date() });
    return { kind: "redirect", url: `/checkout/complete?reference=${encodeURIComponent(reference)}`, reference };
  }

  try {
    const result = await initializeTransaction({
      email: user.email,
      amountKobo: order.amountKobo,
      reference,
      callbackUrl: siteUrl(`/checkout/complete`),
      metadata: { orderId: order.id, userId: user.id, courseId },
    });
    return { kind: "redirect", url: result.authorization_url, reference };
  } catch (error) {
    console.error("Paystack initialise failed", reference, error instanceof Error ? error.message : error);
    await db.order.update({ where: { id: order.id }, data: { status: "FAILED", failureReason: "Could not reach Paystack to start the payment" } });
    return { kind: "error", message: "We couldn't reach Paystack just now. Please try again in a moment." };
  }
}

type Completion = { provider: string; providerTxnId: string | null; channel: string | null; paidAt: Date };

/**
 * Marks an order paid and activates the enrolment, exactly once. The conditional
 * update means duplicate webhooks, a webhook racing the callback page, or a retry
 * can never grant twice or double-count a discount.
 */
async function completeOrder(order: Order, completion: Completion) {
  const granted = await db.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({
      where: { id: order.id, status: { not: "SUCCESS" } },
      data: { status: "SUCCESS", paidAt: completion.paidAt, verifiedAt: new Date(), providerTxnId: completion.providerTxnId, channel: completion.channel, failureReason: null },
    });
    if (claimed.count !== 1) return false;
    if (order.discountId) await tx.discount.update({ where: { id: order.discountId }, data: { redemptionCount: { increment: 1 } } });
    const existing = await tx.enrollment.findUnique({ where: { userId_courseId: { userId: order.userId, courseId: order.courseId } } });
    if (!existing) {
      await tx.enrollment.create({ data: { userId: order.userId, courseId: order.courseId, orderId: order.id, activatedAt: completion.paidAt } });
    } else if (existing.status !== "ACTIVE") {
      await tx.enrollment.update({ where: { id: existing.id }, data: { status: "ACTIVE", orderId: order.id, activatedAt: completion.paidAt } });
    }
    return true;
  });
  if (granted) await sendEnrolmentEmails(order.id);
  return granted;
}

async function sendEnrolmentEmails(orderId: string) {
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { user: true, course: true } });
  const [telegramUrl, communityMessage] = await Promise.all([getSetting("community.telegramUrl"), getSetting("community.message")]);
  const base = { name: order.user.name, courseTitle: order.course.title };
  if (order.amountKobo > 0) {
    await sendTemplatedEmail({ template: "payment_confirmation", to: order.user.email, userId: order.userId, dedupeKey: `payment_confirmation:${order.id}`, variables: { ...base, amount: formatNaira(order.amountKobo), reference: order.reference, paidAt: order.paidAt ? formatDateTimeWat(order.paidAt) : "" } });
  }
  await sendTemplatedEmail({ template: "enrolment", to: order.user.email, userId: order.userId, dedupeKey: `enrolment:${order.userId}:${order.courseId}`, variables: { ...base, dashboardUrl: siteUrl("/dashboard") } });
  if (telegramUrl) {
    await sendTemplatedEmail({ template: "telegram_invite", to: order.user.email, userId: order.userId, dedupeKey: `telegram_invite:${order.userId}`, variables: { name: order.user.name, communityMessage, telegramUrl } });
  }
}

export type VerificationOutcome = "granted" | "already_paid" | "pending" | "failed" | "abandoned" | "mismatch" | "unknown_order";

/**
 * Applies a transaction that Paystack itself returned from /transaction/verify.
 * Callers must never pass data that came from a browser or an unverified webhook body.
 */
export async function applyVerifiedTransaction(transaction: PaystackTransaction): Promise<{ outcome: VerificationOutcome; order: Order | null }> {
  const order = await db.order.findUnique({ where: { reference: transaction.reference } });
  if (!order) return { outcome: "unknown_order", order: null };
  if (order.status === "SUCCESS") return { outcome: "already_paid", order };

  if (transaction.status === "success") {
    const paidKobo = transaction.requested_amount ?? transaction.amount;
    if (transaction.currency !== "NGN" || paidKobo !== order.amountKobo) {
      await db.order.update({ where: { id: order.id }, data: { status: "FAILED", failureReason: `Amount or currency mismatch: Paystack reported ${transaction.currency} ${paidKobo} kobo` } });
      console.error(`Payment mismatch on ${order.reference}: expected NGN ${order.amountKobo}, got ${transaction.currency} ${paidKobo}`);
      return { outcome: "mismatch", order };
    }
    const paidAt = transaction.paid_at ? new Date(transaction.paid_at) : new Date();
    const granted = await completeOrder(order, { provider: "paystack", providerTxnId: String(transaction.id), channel: transaction.channel ?? null, paidAt: Number.isNaN(paidAt.getTime()) ? new Date() : paidAt });
    return { outcome: granted ? "granted" : "already_paid", order };
  }

  if (transaction.status === "failed" || transaction.status === "abandoned" || transaction.status === "reversed") {
    const status = transaction.status === "abandoned" ? "ABANDONED" : "FAILED";
    const changed = await db.order.updateMany({ where: { id: order.id, status: "PENDING" }, data: { status, failureReason: transaction.gateway_response?.slice(0, 300) ?? transaction.status } });
    if (changed.count === 1 && status === "FAILED") {
      const user = await db.user.findUniqueOrThrow({ where: { id: order.userId } });
      const course = await db.course.findUniqueOrThrow({ where: { id: order.courseId } });
      await sendTemplatedEmail({ template: "payment_failed", to: user.email, userId: user.id, dedupeKey: `payment_failed:${order.id}`, variables: { name: user.name, courseTitle: course.title, retryUrl: siteUrl("/checkout"), reference: order.reference } });
    }
    return { outcome: status === "ABANDONED" ? "abandoned" : "failed", order };
  }

  return { outcome: "pending", order };
}

/** Asks Paystack for the truth about one of our references and applies it. */
export async function verifyAndApply(reference: string) {
  const transaction = await verifyTransaction(reference);
  if (transaction.reference !== reference) throw new Error("Paystack returned a different reference");
  return applyVerifiedTransaction(transaction);
}

export function isUniqueViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
