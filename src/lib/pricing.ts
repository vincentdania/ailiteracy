import type { Discount } from "@prisma/client";
import { db } from "@/lib/db";
import { formatNaira } from "@/lib/money";

/** Paystack's smallest NGN charge is ₦50. Anything between ₦0 and ₦50 is rounded up. */
export const MIN_CHARGE_KOBO = 5_000;

export type Quote = {
  listPriceKobo: number;
  discountKobo: number;
  amountKobo: number;
  discount: Pick<Discount, "id" | "name" | "code" | "kind" | "value"> | null;
  /** Set when a typed code could not be used. */
  codeError?: string;
};

export function normaliseCode(code: string | null | undefined) {
  return (code ?? "").trim().toUpperCase().replace(/\s+/g, "");
}

export function discountUsable(discount: Discount, courseId: string, now = new Date()) {
  if (!discount.isActive) return "This code is no longer active.";
  if (discount.courseId && discount.courseId !== courseId) return "This code does not apply to this course.";
  if (discount.startsAt && discount.startsAt > now) return "This code is not active yet.";
  if (discount.endsAt && discount.endsAt <= now) return "This code has expired.";
  if (discount.maxRedemptions !== null && discount.redemptionCount >= discount.maxRedemptions) return "This code has been fully used.";
  return null;
}

export function discountAmount(listPriceKobo: number, discount: Pick<Discount, "kind" | "value">) {
  const raw = discount.kind === "PERCENT" ? Math.round((listPriceKobo * discount.value) / 100) : discount.value;
  const capped = Math.min(Math.max(raw, 0), listPriceKobo);
  const remaining = listPriceKobo - capped;
  // Keep any paid amount above Paystack's minimum; a full discount stays free.
  if (remaining > 0 && remaining < MIN_CHARGE_KOBO) return Math.max(0, listPriceKobo - MIN_CHARGE_KOBO);
  return capped;
}

export function describeDiscount(discount: Pick<Discount, "kind" | "value">) {
  return discount.kind === "PERCENT" ? `${discount.value}% off` : `${formatNaira(discount.value)} off`;
}

/**
 * Works out what a student pays now. A valid typed code wins if it saves more
 * than an automatic promotion; otherwise the best automatic promotion applies.
 */
export async function quoteCourse(course: { id: string; priceKobo: number }, typedCode?: string | null, now = new Date()): Promise<Quote> {
  const code = normaliseCode(typedCode);
  const automatic = await db.discount.findMany({
    where: { code: null, isActive: true, OR: [{ courseId: null }, { courseId: course.id }] },
  });
  const candidates: Discount[] = automatic.filter((discount) => !discountUsable(discount, course.id, now));
  let codeError: string | undefined;
  if (code) {
    const typed = await db.discount.findUnique({ where: { code } });
    const problem = typed ? discountUsable(typed, course.id, now) : "We don't recognise that code. Check it and try again.";
    if (typed && !problem) candidates.push(typed);
    else codeError = problem ?? undefined;
  }
  let best: Discount | null = null;
  let bestAmount = 0;
  for (const candidate of candidates) {
    const amount = discountAmount(course.priceKobo, candidate);
    if (amount > bestAmount) { best = candidate; bestAmount = amount; }
  }
  if (code && !codeError && best?.code !== code) codeError = "A better offer is already applied.";
  return {
    listPriceKobo: course.priceKobo,
    discountKobo: bestAmount,
    amountKobo: course.priceKobo - bestAmount,
    discount: best ? { id: best.id, name: best.name, code: best.code, kind: best.kind, value: best.value } : null,
    codeError,
  };
}
