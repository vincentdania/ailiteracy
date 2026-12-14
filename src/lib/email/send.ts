import { Resend } from "resend";
import { db } from "@/lib/db";
import { EMAIL_TEMPLATES, type EmailTemplateKey } from "@/lib/email/templates";
import { fillPlaceholders, renderEmail } from "@/lib/email/render";

type SendInput = {
  template: EmailTemplateKey;
  to: string;
  userId?: string | null;
  variables: Record<string, string>;
  /** Stops the same notice being sent twice, e.g. `payment_confirmation:<orderId>`. */
  dedupeKey?: string;
};

export type SendResult = { status: "SENT" | "FAILED" | "SKIPPED"; id?: string; error?: string };

/** Admin overrides win over the code defaults. Required templates cannot be switched off. */
export async function resolveTemplate(key: EmailTemplateKey) {
  const fallback = EMAIL_TEMPLATES[key];
  const override = await db.emailTemplate.findUnique({ where: { key } });
  const required = "required" in fallback && fallback.required === true;
  return {
    subject: override?.subject || fallback.subject,
    body: override?.body || fallback.body,
    enabled: required || (override?.isEnabled ?? true),
  };
}

async function deliver(message: { to: string; subject: string; html: string; text: string }) {
  if (process.env.INTEGRATION_MODE !== "live") {
    console.info(`[email:mock] to=${message.to} subject=${message.subject}\n${message.text}`);
    return { id: `mock-${Date.now()}` };
  }
  if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is not set");
  const resend = new Resend(process.env.RESEND_API_KEY);
  const result = await resend.emails.send({
    from: process.env.EMAIL_FROM || "Learn Hyrax <noreply@updates.hyrax.ng>",
    replyTo: process.env.SUPPORT_EMAIL || "team@hyrax.ng",
    ...message,
  });
  if (result.error) throw new Error(result.error.message);
  return { id: result.data?.id };
}

/**
 * Sends a templated email and records it in the outbox. Never throws for
 * delivery problems: callers such as the payment webhook must not fail
 * because an email could not be sent. Check the returned status when it matters.
 */
export async function sendTemplatedEmail(input: SendInput): Promise<SendResult> {
  const template = await resolveTemplate(input.template);
  const subject = fillPlaceholders(template.subject, input.variables).slice(0, 200);

  if (input.dedupeKey) {
    const existing = await db.emailMessage.findUnique({ where: { dedupeKey: input.dedupeKey } });
    if (existing && existing.status !== "FAILED") return { status: "SKIPPED" };
  }

  const data = { to: input.to, userId: input.userId ?? null, templateKey: input.template, subject };
  const record = input.dedupeKey
    ? await db.emailMessage.upsert({ where: { dedupeKey: input.dedupeKey }, create: { ...data, dedupeKey: input.dedupeKey }, update: { ...data, status: "QUEUED", error: null } })
    : await db.emailMessage.create({ data });

  if (!template.enabled) {
    await db.emailMessage.update({ where: { id: record.id }, data: { status: "SKIPPED", error: "Template switched off" } });
    return { status: "SKIPPED" };
  }

  const { html, text } = renderEmail(fillPlaceholders(template.body, input.variables));
  try {
    const delivered = await deliver({ to: input.to, subject, html, text });
    await db.emailMessage.update({ where: { id: record.id }, data: { status: "SENT", providerId: delivered.id ?? null, sentAt: new Date(), attempts: { increment: 1 } } });
    return { status: "SENT", id: delivered.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Email ${input.template} to user ${input.userId ?? "-"} failed: ${message}`);
    await db.emailMessage.update({ where: { id: record.id }, data: { status: "FAILED", error: message.slice(0, 500), attempts: { increment: 1 } } });
    return { status: "FAILED", error: message };
  }
}
