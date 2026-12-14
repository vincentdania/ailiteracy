import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createUser, hasDatabase, resetDatabase } from "./helpers";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

// Paystack is replaced by an in-memory fake that the tests control.
const paystack = vi.hoisted(() => ({
  transactions: new Map<string, { id: number; status: string; reference: string; amount: number; currency: string; paid_at: string; channel: string }>(),
  verifyFails: false,
}));
vi.mock("@/lib/payments/paystack", async (original) => {
  const actual = await original<typeof import("@/lib/payments/paystack")>();
  return {
    ...actual,
    paystackConfigured: () => true,
    initializeTransaction: async (input: { reference: string; amountKobo: number }) => {
      paystack.transactions.set(input.reference, { id: paystack.transactions.size + 1000, status: "ongoing", reference: input.reference, amount: input.amountKobo, currency: "NGN", paid_at: new Date().toISOString(), channel: "card" });
      return { authorization_url: `https://checkout.paystack.test/${input.reference}`, access_code: "x", reference: input.reference };
    },
    verifyTransaction: async (reference: string) => {
      if (paystack.verifyFails) throw new actual.PaystackError("Paystack is down", true);
      const transaction = paystack.transactions.get(reference);
      if (!transaction) throw new actual.PaystackError("Transaction reference not found", false);
      return transaction;
    },
  };
});

const SECRET = "sk_test_integration";
process.env.PAYSTACK_SECRET_KEY = SECRET;

const { db } = await import("@/lib/db");
const { startCheckout, applyVerifiedTransaction, verifyAndApply } = await import("@/lib/payments/orders");
const { POST: webhook } = await import("@/app/api/webhooks/paystack/route");

async function createCourse() {
  return db.course.create({ data: { slug: "personal-ai-agents-masterclass", title: "Personal AI Agents Masterclass", tagline: "t", description: "d", priceKobo: 2_000_000, isPublished: true } });
}

function pay(reference: string, overrides: Partial<{ status: string; amount: number; currency: string }> = {}) {
  const transaction = paystack.transactions.get(reference)!;
  Object.assign(transaction, { status: "success", ...overrides });
  return transaction;
}

function signedWebhook(body: object) {
  const raw = JSON.stringify(body);
  return new Request("http://localhost/api/webhooks/paystack", { method: "POST", body: raw, headers: { "x-paystack-signature": createHmac("sha512", SECRET).update(raw).digest("hex") } });
}

async function checkout(userId: string, email: string, courseId: string, code?: string) {
  const result = await startCheckout({ id: userId, email }, courseId, code);
  if (result.kind !== "redirect") throw new Error(`unexpected ${result.kind}: ${"message" in result ? result.message : ""}`);
  return result.reference;
}

describe.skipIf(!hasDatabase)("payments", () => {
  beforeEach(async () => { await resetDatabase(); paystack.transactions.clear(); paystack.verifyFails = false; });

  it("creates a pending order priced on the server and grants nothing yet", async () => {
    const [user, course] = await Promise.all([createUser(), createCourse()]);
    const reference = await checkout(user.id, user.email, course.id);
    const order = await db.order.findUniqueOrThrow({ where: { reference } });
    expect(order).toMatchObject({ status: "PENDING", amountKobo: 2_000_000, listPriceKobo: 2_000_000, discountKobo: 0 });
    expect(await db.enrollment.count()).toBe(0);
  });

  it("activates the course once on a verified success, however many times it is reported", async () => {
    const [user, course] = await Promise.all([createUser(), createCourse()]);
    const reference = await checkout(user.id, user.email, course.id);
    const transaction = pay(reference);
    const results = await Promise.all([applyVerifiedTransaction(transaction), applyVerifiedTransaction(transaction), verifyAndApply(reference)]);
    expect(results.filter((result) => result.outcome === "granted")).toHaveLength(1);
    expect(await db.enrollment.findMany({ where: { userId: user.id } })).toHaveLength(1);
    expect((await db.order.findUniqueOrThrow({ where: { reference } })).status).toBe("SUCCESS");
    expect(await db.emailMessage.count({ where: { userId: user.id, templateKey: "payment_confirmation" } })).toBe(1);
    expect(await db.emailMessage.count({ where: { userId: user.id, templateKey: "enrolment" } })).toBe(1);
  });

  it("refuses a payment whose amount or currency does not match the order", async () => {
    const [user, course] = await Promise.all([createUser(), createCourse()]);
    const reference = await checkout(user.id, user.email, course.id);
    expect((await applyVerifiedTransaction(pay(reference, { amount: 100_000 }))).outcome).toBe("mismatch");
    expect(await db.enrollment.count()).toBe(0);
    expect((await db.order.findUniqueOrThrow({ where: { reference } })).status).toBe("FAILED");
  });

  it("keeps pending payments locked and marks failures, emailing once", async () => {
    const [user, course] = await Promise.all([createUser(), createCourse()]);
    const reference = await checkout(user.id, user.email, course.id);
    expect((await verifyAndApply(reference)).outcome).toBe("pending");
    pay(reference, { status: "failed" });
    expect((await verifyAndApply(reference)).outcome).toBe("failed");
    expect((await verifyAndApply(reference)).outcome).toBe("failed");
    expect(await db.enrollment.count()).toBe(0);
    expect(await db.emailMessage.count({ where: { templateKey: "payment_failed" } })).toBe(1);
  });

  it("lets a student retry after a failure and still enrols them once", async () => {
    const [user, course] = await Promise.all([createUser(), createCourse()]);
    const first = await checkout(user.id, user.email, course.id);
    pay(first, { status: "abandoned" });
    await verifyAndApply(first);
    const second = await checkout(user.id, user.email, course.id);
    expect(second).not.toBe(first);
    pay(second);
    expect((await verifyAndApply(second)).outcome).toBe("granted");
    expect(await startCheckout({ id: user.id, email: user.email }, course.id)).toEqual({ kind: "enrolled" });
  });

  it("applies discount codes, checks their limits and counts a redemption only when paid", async () => {
    const [user, other, course] = await Promise.all([createUser(), createUser(), createCourse()]);
    await db.discount.create({ data: { name: "Launch", code: "LAUNCH25", kind: "PERCENT", value: 25, maxRedemptions: 1 } });
    const reference = await checkout(user.id, user.email, course.id, " launch25 ");
    const order = await db.order.findUniqueOrThrow({ where: { reference } });
    expect(order).toMatchObject({ amountKobo: 1_500_000, discountKobo: 500_000, discountCode: "LAUNCH25" });
    expect((await db.discount.findUniqueOrThrow({ where: { code: "LAUNCH25" } })).redemptionCount).toBe(0);
    await verifyAndApply(pay(reference).reference);
    expect((await db.discount.findUniqueOrThrow({ where: { code: "LAUNCH25" } })).redemptionCount).toBe(1);
    expect(await startCheckout({ id: other.id, email: other.email }, course.id, "LAUNCH25")).toEqual({ kind: "error", message: "This code has been fully used." });
    expect(await startCheckout({ id: other.id, email: other.email }, course.id, "NOPE")).toMatchObject({ kind: "error" });
  });

  it("ignores expired codes and applies automatic promotions", async () => {
    const [user, course] = await Promise.all([createUser(), createCourse()]);
    await db.discount.create({ data: { name: "Old", code: "OLD", kind: "FIXED", value: 1_000_000, endsAt: new Date(Date.now() - 1000) } });
    expect(await startCheckout({ id: user.id, email: user.email }, course.id, "OLD")).toEqual({ kind: "error", message: "This code has expired." });
    await db.discount.create({ data: { name: "December promo", kind: "FIXED", value: 500_000, startsAt: new Date(Date.now() - 1000) } });
    const reference = await checkout(user.id, user.email, course.id);
    expect((await db.order.findUniqueOrThrow({ where: { reference } })).amountKobo).toBe(1_500_000);
  });

  it("enrols straight away when a code makes the course free", async () => {
    const [user, course] = await Promise.all([createUser(), createCourse()]);
    await db.discount.create({ data: { name: "Scholarship", code: "SCHOLAR", kind: "PERCENT", value: 100 } });
    await checkout(user.id, user.email, course.id, "SCHOLAR");
    expect(await db.enrollment.count({ where: { userId: user.id, status: "ACTIVE" } })).toBe(1);
    expect(await db.emailMessage.count({ where: { templateKey: "payment_confirmation" } })).toBe(0);
  });

  describe("webhook", () => {
    it("rejects unsigned or wrongly signed requests", async () => {
      const response = await webhook(new Request("http://localhost/api/webhooks/paystack", { method: "POST", body: "{}", headers: { "x-paystack-signature": "bad" } }));
      expect(response.status).toBe(401);
      expect(await db.paymentEvent.count()).toBe(0);
    });

    it("grants access after re-verifying, and ignores duplicate deliveries", async () => {
      const [user, course] = await Promise.all([createUser(), createCourse()]);
      const reference = await checkout(user.id, user.email, course.id);
      const transaction = pay(reference);
      const body = { event: "charge.success", data: { id: transaction.id, reference, status: "success", amount: transaction.amount } };
      const [first, second] = await Promise.all([webhook(signedWebhook(body)), webhook(signedWebhook(body))]);
      expect([first.status, second.status]).toEqual([200, 200]);
      expect(await db.enrollment.count({ where: { userId: user.id } })).toBe(1);
      expect(await db.paymentEvent.count()).toBe(1);
    });

    it("does not trust the webhook body: an unpaid order stays locked", async () => {
      const [user, course] = await Promise.all([createUser(), createCourse()]);
      const reference = await checkout(user.id, user.email, course.id);
      // Signed body claims success, but Paystack's API says the payment is still in progress.
      const response = await webhook(signedWebhook({ event: "charge.success", data: { id: 1, reference, status: "success" } }));
      expect(response.status).toBe(503);
      expect(await db.enrollment.count()).toBe(0);
    });

    it("asks Paystack to retry when verification is temporarily unavailable", async () => {
      const [user, course] = await Promise.all([createUser(), createCourse()]);
      const reference = await checkout(user.id, user.email, course.id);
      const transaction = pay(reference);
      const body = { event: "charge.success", data: { id: transaction.id, reference } };
      paystack.verifyFails = true;
      expect((await webhook(signedWebhook(body))).status).toBe(503);
      paystack.verifyFails = false;
      expect((await webhook(signedWebhook(body))).status).toBe(200);
      expect(await db.enrollment.count()).toBe(1);
    });

    it("acknowledges references that are not ours without changing anything", async () => {
      const response = await webhook(signedWebhook({ event: "charge.success", data: { id: 9, reference: "T-OLD-ACADEMY" } }));
      expect(response.status).toBe(200);
      expect((await db.paymentEvent.findFirstOrThrow()).outcome).toBe("unknown_order");
    });
  });
});
