import { db } from "@/lib/db";
import { secureToken, tokenHash } from "@/lib/security";
import { siteUrl } from "@/lib/utils";
import { sendTemplatedEmail } from "@/lib/email/send";

export const TOKEN_TTL_MS = 60 * 60 * 1000;

/** Invalidates older links and emails a fresh verification link. */
export async function sendVerificationLink(user: { id: string; name: string; email: string }) {
  const token = secureToken();
  await db.$transaction([
    db.emailVerificationToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
    db.emailVerificationToken.create({ data: { userId: user.id, tokenHash: tokenHash(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS) } }),
  ]);
  const verifyUrl = siteUrl(`/verify-email?token=${encodeURIComponent(token)}`);
  const result = await sendTemplatedEmail({ template: "verify_email", to: user.email, userId: user.id, variables: { name: user.name, verifyUrl } });
  return { ...result, verifyUrl };
}

export async function sendPasswordResetLink(user: { id: string; name: string; email: string }) {
  const token = secureToken();
  await db.$transaction([
    db.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
    db.passwordResetToken.create({ data: { userId: user.id, tokenHash: tokenHash(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS) } }),
  ]);
  const resetUrl = siteUrl(`/reset-password?token=${encodeURIComponent(token)}`);
  const result = await sendTemplatedEmail({ template: "password_reset", to: user.email, userId: user.id, variables: { name: user.name, resetUrl } });
  return { ...result, resetUrl };
}

/** Marks a token used in the same statement that checks it, so a link works exactly once. */
export async function consumeToken(kind: "verify" | "reset", token: string) {
  const hash = tokenHash(token);
  const now = new Date();
  const table = kind === "verify" ? db.emailVerificationToken : db.passwordResetToken;
  const record = await (table as typeof db.emailVerificationToken).findUnique({ where: { tokenHash: hash } });
  if (!record || record.usedAt || record.expiresAt <= now) return null;
  const claimed = await (table as typeof db.emailVerificationToken).updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: now } });
  return claimed.count === 1 ? record.userId : null;
}

/** Checks a reset token without using it, so the form only shows for a live link. */
export async function peekResetToken(token: string) {
  const record = await db.passwordResetToken.findUnique({ where: { tokenHash: tokenHash(token) } });
  return Boolean(record && !record.usedAt && record.expiresAt > new Date());
}
