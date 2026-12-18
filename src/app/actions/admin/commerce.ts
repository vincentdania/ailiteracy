"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AdminActionState } from "@/app/actions/admin/users";
import { audit } from "@/lib/audit";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { sendTemplatedEmail } from "@/lib/email/send";
import { assertPermission } from "@/lib/guards";
import { formatNaira, nairaToKobo } from "@/lib/money";
import { verifyAndApply } from "@/lib/payments/orders";
import { PaystackError } from "@/lib/payments/paystack";
import { MIN_CHARGE_KOBO, normaliseCode } from "@/lib/pricing";
import { getSetting } from "@/lib/settings";
import { watInputToDate } from "@/lib/time";
import { siteUrl } from "@/lib/utils";

const fail = (error: z.ZodError) => ({ ok: false, message: error.issues[0]?.message ?? "Check the form." });

function revalidateCommerce() {
  for (const path of ["/admin/pricing", "/admin/payments", "/", "/checkout", "/dashboard"]) revalidatePath(path);
}

// ── Course price ────────────────────────────────────────────────────────────

const priceSchema = z.object({ naira: z.coerce.number({ message: "Enter the price in Naira." }).min(MIN_CHARGE_KOBO / 100, `The price must be at least ${formatNaira(MIN_CHARGE_KOBO)}, Paystack's minimum.`).max(10_000_000) });

/** Changes the price for new checkouts. Orders already started keep the amount they were created with. */
export async function setCoursePriceAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("pricing.manage");
  const parsed = priceSchema.safeParse({ naira: String(formData.get("naira") ?? "").replace(/[₦,\s]/g, "") });
  if (!parsed.success) return fail(parsed.error);
  const course = await getFlagshipCourse();
  if (!course) return { ok: false, message: "The course has not been set up." };
  const priceKobo = nairaToKobo(parsed.data.naira);
  if (priceKobo === course.priceKobo) return { ok: true, message: "No change." };
  await db.course.update({ where: { id: course.id }, data: { priceKobo } });
  await audit({ actorId: actor.id, action: "course.price_changed", targetType: "Course", targetId: course.id, details: { fromKobo: course.priceKobo, toKobo: priceKobo } });
  revalidateCommerce();
  return { ok: true, message: `Price changed to ${formatNaira(priceKobo)} for new checkouts.` };
}

// ── Discounts ───────────────────────────────────────────────────────────────

const discountSchema = z.object({
  id: z.string().max(40).optional(),
  name: z.string().trim().min(3, "Give the discount a name you'll recognise.").max(120),
  code: z.string().max(40),
  kind: z.enum(["PERCENT", "FIXED"]),
  value: z.coerce.number().positive("Enter the discount amount."),
  startsAt: z.string().trim(),
  endsAt: z.string().trim(),
  maxRedemptions: z.string().trim().regex(/^\d*$/, "The usage limit must be a whole number."),
});

/** Creates or edits a typed code, or an automatic promotion when the code is left empty. */
export async function saveDiscountAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("pricing.manage");
  const parsed = discountSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    code: formData.get("code") ?? "",
    kind: formData.get("kind"),
    value: formData.get("value"),
    startsAt: formData.get("startsAt") ?? "",
    endsAt: formData.get("endsAt") ?? "",
    maxRedemptions: formData.get("maxRedemptions") ?? "",
  });
  if (!parsed.success) return fail(parsed.error);
  const input = parsed.data;
  const code = normaliseCode(input.code) || null;
  if (code && !/^[A-Z0-9-]{3,30}$/.test(code)) return { ok: false, message: "Codes use 3 to 30 letters, numbers or hyphens." };
  if (input.kind === "PERCENT" && (!Number.isInteger(input.value) || input.value > 100)) return { ok: false, message: "A percentage is a whole number from 1 to 100." };
  const value = input.kind === "PERCENT" ? input.value : nairaToKobo(input.value);
  const startsAt = input.startsAt ? watInputToDate(input.startsAt) : null;
  const endsAt = input.endsAt ? watInputToDate(input.endsAt) : null;
  if ((input.startsAt && !startsAt) || (input.endsAt && !endsAt)) return { ok: false, message: "Check the start and end dates." };
  if (startsAt && endsAt && endsAt <= startsAt) return { ok: false, message: "The end must be after the start." };
  const maxRedemptions = input.maxRedemptions === "" ? null : Number(input.maxRedemptions);
  if (maxRedemptions !== null && maxRedemptions < 1) return { ok: false, message: "Leave the usage limit empty for no limit, or enter 1 or more." };
  const course = await getFlagshipCourse();
  if (!course) return { ok: false, message: "The course has not been set up." };
  if (code) {
    const clash = await db.discount.findFirst({ where: { code, ...(input.id ? { id: { not: input.id } } : {}) }, select: { id: true } });
    if (clash) return { ok: false, message: `The code ${code} is already used by another discount.` };
  }
  const data = { name: input.name, code, kind: input.kind, value, startsAt, endsAt, maxRedemptions, isActive: formData.get("isActive") === "on", courseId: course.id };

  if (input.id) {
    const existing = await db.discount.findUnique({ where: { id: input.id } });
    if (!existing) return { ok: false, message: "That discount no longer exists." };
    await db.discount.update({ where: { id: input.id }, data });
    await audit({ actorId: actor.id, action: "discount.updated", targetType: "Discount", targetId: input.id, details: { name: data.name, code, kind: data.kind, value, active: data.isActive } });
    revalidateCommerce();
    return { ok: true, message: "Discount saved." };
  }
  const created = await db.discount.create({ data: { ...data, createdById: actor.id } });
  await audit({ actorId: actor.id, action: "discount.created", targetType: "Discount", targetId: created.id, details: { name: data.name, code, kind: data.kind, value, active: data.isActive } });
  revalidateCommerce();
  return { ok: true, message: code ? `Discount code ${code} created.` : "Automatic promotion created. It applies to everyone at checkout while it is active." };
}

// ── Payments ────────────────────────────────────────────────────────────────

/** Asks Paystack again about a pending order. Access is only ever granted from Paystack's own answer. */
export async function reverifyOrderAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("payments.view");
  const id = z.string().min(1).max(40).parse(formData.get("orderId"));
  const order = await db.order.findUnique({ where: { id } });
  if (!order) return { ok: false, message: "That order no longer exists." };
  if (order.amountKobo === 0) return { ok: false, message: "Free orders are not sent to Paystack." };
  try {
    const { outcome } = await verifyAndApply(order.reference);
    await audit({ actorId: actor.id, action: "order.reverified", targetType: "Order", targetId: id, details: { reference: order.reference, outcome } });
    revalidatePath(`/admin/payments/${id}`);
    revalidatePath("/admin/payments");
    const messages: Record<string, string> = {
      granted: "Paystack confirmed the payment. The student now has access.",
      already_paid: "This order was already paid.",
      pending: "Paystack still reports this payment as pending.",
      failed: "Paystack reports this payment as failed.",
      abandoned: "Paystack reports that the student left before paying.",
      mismatch: "Paystack's amount or currency didn't match the order, so access was NOT granted. Check the Paystack dashboard.",
      unknown_order: "Paystack doesn't recognise this reference.",
    };
    return { ok: outcome !== "mismatch", message: messages[outcome] ?? outcome };
  } catch (error) {
    if (error instanceof PaystackError) return { ok: false, message: `Paystack couldn't be reached or refused the request: ${error.message}` };
    throw error;
  }
}

// ── Manual enrolment ────────────────────────────────────────────────────────

const enrolSchema = z.object({ userId: z.string().min(1).max(40), reason: z.string().trim().min(3, "Give a short reason; it goes in the audit log.").max(300) });

/** Gives a student access without a payment, e.g. a scholarship or a payment confirmed outside Paystack. */
export async function grantEnrollmentAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("students.manage");
  const parsed = enrolSchema.safeParse({ userId: formData.get("userId"), reason: formData.get("reason") });
  if (!parsed.success) return fail(parsed.error);
  const { userId, reason } = parsed.data;
  const [user, course] = await Promise.all([db.user.findUnique({ where: { id: userId } }), getFlagshipCourse()]);
  if (!user || !course) return { ok: false, message: "That account or course no longer exists." };
  const existing = await db.enrollment.findUnique({ where: { userId_courseId: { userId, courseId: course.id } } });
  if (existing?.status === "ACTIVE") return { ok: true, message: "This person already has access." };
  if (existing) await db.enrollment.update({ where: { id: existing.id }, data: { status: "ACTIVE", grantedById: actor.id, activatedAt: new Date() } });
  else await db.enrollment.create({ data: { userId, courseId: course.id, grantedById: actor.id } });
  await audit({ actorId: actor.id, action: "enrollment.granted", targetType: "User", targetId: userId, details: { reason, reactivated: Boolean(existing) } });
  if (formData.get("notify") === "on") {
    await sendTemplatedEmail({ template: "enrolment", to: user.email, userId, dedupeKey: `enrolment_manual:${userId}:${Date.now()}`, variables: { name: user.name, courseTitle: course.title, dashboardUrl: siteUrl("/dashboard") } });
    const [telegramUrl, communityMessage] = await Promise.all([getSetting("community.telegramUrl"), getSetting("community.message")]);
    if (telegramUrl) await sendTemplatedEmail({ template: "telegram_invite", to: user.email, userId, dedupeKey: `telegram_invite:${userId}`, variables: { name: user.name, communityMessage, telegramUrl } });
  }
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true, message: "Access granted." };
}

/** Removes access, for example after a refund. Progress, submissions and payment records are kept. */
export async function revokeEnrollmentAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("students.manage");
  const parsed = enrolSchema.safeParse({ userId: formData.get("userId"), reason: formData.get("reason") });
  if (!parsed.success) return fail(parsed.error);
  const { userId, reason } = parsed.data;
  const course = await getFlagshipCourse();
  if (!course) return { ok: false, message: "The course has not been set up." };
  const updated = await db.enrollment.updateMany({ where: { userId, courseId: course.id, status: "ACTIVE" }, data: { status: "REVOKED" } });
  if (!updated.count) return { ok: false, message: "This person doesn't have active access." };
  await audit({ actorId: actor.id, action: "enrollment.revoked", targetType: "User", targetId: userId, details: { reason } });
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true, message: "Access removed. Their records are kept, and you can grant access again later." };
}

// ── Certificates ────────────────────────────────────────────────────────────

const revokeSchema = z.object({ id: z.string().min(1).max(40), reason: z.string().trim().min(5, "Give the reason; it is kept in the audit log.").max(300) });

export async function revokeCertificateAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("certificates.manage");
  const parsed = revokeSchema.safeParse({ id: formData.get("id"), reason: formData.get("reason") });
  if (!parsed.success) return fail(parsed.error);
  const certificate = await db.certificate.findUnique({ where: { id: parsed.data.id } });
  if (!certificate || certificate.revokedAt) return { ok: false, message: "That certificate is already revoked or no longer exists." };
  await db.certificate.update({ where: { id: certificate.id }, data: { revokedAt: new Date(), revokedReason: parsed.data.reason } });
  await audit({ actorId: actor.id, action: "certificate.revoked", targetType: "Certificate", targetId: certificate.id, details: { publicId: certificate.publicId, reason: parsed.data.reason } });
  revalidatePath("/admin/certificates");
  revalidatePath(`/verify/${certificate.publicId}`);
  return { ok: true, message: `${certificate.publicId} revoked. The verification page now says so.` };
}

export async function reinstateCertificateAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("certificates.manage");
  const id = z.string().min(1).max(40).parse(formData.get("id"));
  const certificate = await db.certificate.findUnique({ where: { id } });
  if (!certificate?.revokedAt) return { ok: false, message: "That certificate isn't revoked." };
  await db.certificate.update({ where: { id }, data: { revokedAt: null, revokedReason: null } });
  await audit({ actorId: actor.id, action: "certificate.reinstated", targetType: "Certificate", targetId: id, details: { publicId: certificate.publicId } });
  revalidatePath("/admin/certificates");
  revalidatePath(`/verify/${certificate.publicId}`);
  return { ok: true, message: `${certificate.publicId} is valid again.` };
}
