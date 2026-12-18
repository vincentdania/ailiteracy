"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AdminActionState } from "@/app/actions/admin/users";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { sampleVariables } from "@/lib/email/samples";
import { sendTemplatedEmail } from "@/lib/email/send";
import { EMAIL_TEMPLATES, type EmailTemplateKey } from "@/lib/email/templates";
import { assertPermission } from "@/lib/guards";
import { enforceRateLimit } from "@/lib/redis";

const keySchema = z.string().refine((value): value is EmailTemplateKey => value in EMAIL_TEMPLATES, "Unknown template.");
const templateSchema = z.object({
  key: keySchema,
  subject: z.string().trim().min(3, "Write a subject line.").max(200),
  body: z.string().trim().min(10, "Write the email.").max(10_000),
});

/** Saves an override. Placeholders the code doesn't provide would print empty, so they are refused. */
export async function saveEmailTemplateAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("settings.manage");
  const parsed = templateSchema.safeParse({ key: formData.get("key"), subject: formData.get("subject"), body: String(formData.get("body") ?? "").replace(/\r\n/g, "\n") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  const { key, subject, body } = parsed.data;
  const definition = EMAIL_TEMPLATES[key];
  const allowed = new Set<string>(definition.variables);
  const unknown = [...`${subject}\n${body}`.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)].map((match) => match[1]!).filter((name) => !allowed.has(name));
  if (unknown.length) return { ok: false, message: `These placeholders aren't available in this email: ${[...new Set(unknown)].map((name) => `{{${name}}}`).join(", ")}.` };
  const required = "required" in definition && definition.required === true;
  const isEnabled = required || formData.get("isEnabled") === "on";
  await db.emailTemplate.upsert({ where: { key }, create: { key, subject, body, isEnabled, updatedById: actor.id }, update: { subject, body, isEnabled, updatedById: actor.id } });
  await audit({ actorId: actor.id, action: "email_template.updated", targetType: "EmailTemplate", targetId: key, details: { enabled: isEnabled } });
  revalidatePath("/admin/emails");
  revalidatePath(`/admin/emails/${key}`);
  return { ok: true, message: isEnabled ? "Saved. New emails use this version." : "Saved and switched off. This email will not be sent." };
}

export async function resetEmailTemplateAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("settings.manage");
  const key = keySchema.parse(formData.get("key"));
  await db.emailTemplate.deleteMany({ where: { key } });
  await audit({ actorId: actor.id, action: "email_template.reset", targetType: "EmailTemplate", targetId: key });
  revalidatePath("/admin/emails");
  revalidatePath(`/admin/emails/${key}`);
  return { ok: true, message: "Back to the default wording." };
}

/** Sends the saved version to the admin's own address with example values. */
export async function sendTestEmailAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("settings.manage");
  const key = keySchema.parse(formData.get("key"));
  const limit = await enforceRateLimit(`test-email:${actor.id}`, 10, 60 * 60);
  if (!limit.allowed) return { ok: false, message: "You've sent several test emails in the last hour. Try again later." };
  const result = await sendTemplatedEmail({ template: key, to: actor.email, userId: actor.id, variables: sampleVariables(EMAIL_TEMPLATES[key].variables) });
  if (result.status === "SENT") return { ok: true, message: `Test sent to ${actor.email}.` };
  if (result.status === "SKIPPED") return { ok: false, message: "This email is switched off, so nothing was sent." };
  return { ok: false, message: `Sending failed: ${result.error ?? "unknown error"}` };
}
