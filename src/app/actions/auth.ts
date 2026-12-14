"use server";

import bcrypt from "bcryptjs";
import { AuthError, CredentialsSignin } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { signIn, signOut } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/redis";
import { verifyRecaptchaToken } from "@/lib/recaptcha";
import { consumeToken, sendPasswordResetLink, sendVerificationLink } from "@/lib/account-tokens";
import { audit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/guards";
import { safeRedirectPath } from "@/lib/utils";

export type FormState = { ok: boolean; message: string; devLink?: string; fieldErrors?: Record<string, string> };

const PASSWORD_RULE = "Use at least 8 characters.";
const password = z.string().min(8, PASSWORD_RULE).max(72, "Use 72 characters or fewer.");
const email = z.string().trim().toLowerCase().email("Enter a valid email address.");

function fieldErrors(error: z.ZodError) {
  return Object.fromEntries(error.issues.map((issue) => [String(issue.path[0]), issue.message]));
}

/** In local mock mode emails are only logged, so show the link on screen to keep testing simple. */
function devLink(url: string) {
  return process.env.INTEGRATION_MODE === "live" ? undefined : url;
}

const signupSchema = z.object({ name: z.string().trim().min(2, "Enter your full name.").max(100), email, password });

export async function signupAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse({ name: formData.get("name"), email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { ok: false, message: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  if (!(await verifyRecaptchaToken(String(formData.get("recaptchaToken") ?? "")))) return { ok: false, message: "Please complete the security check." };
  const limit = await enforceRateLimit(`signup:${parsed.data.email}`, 5, 60 * 60);
  if (!limit.allowed) return { ok: false, message: "Too many attempts. Please try again in an hour." };

  const existing = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (existing?.emailVerified) return { ok: false, message: "An account already exists for this email. Sign in instead, or reset your password." };

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = existing
    ? await db.user.update({ where: { id: existing.id }, data: { name: parsed.data.name, passwordHash } })
    : await db.user.create({ data: { name: parsed.data.name, email: parsed.data.email, passwordHash } });
  const sent = await sendVerificationLink(user);
  if (sent.status === "FAILED") return { ok: false, message: "We could not send the confirmation email. Please try again in a few minutes." };
  return { ok: true, message: `We sent a confirmation link to ${user.email}. Open it to finish creating your account.`, devLink: devLink(sent.verifyUrl) };
}

const GENERIC_RESEND = "If that address needs confirming, a new link is on its way. It works for 1 hour.";

export async function resendVerificationAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = email.safeParse(formData.get("email"));
  if (!parsed.success) return { ok: false, message: "Enter a valid email address." };
  const limit = await enforceRateLimit(`verify-resend:${parsed.data}`, 3, 60 * 60);
  if (!limit.allowed) return { ok: false, message: "Too many requests. Please try again later." };
  const user = await db.user.findUnique({ where: { email: parsed.data } });
  if (user && !user.emailVerified && !user.suspendedAt) {
    const sent = await sendVerificationLink(user);
    return { ok: true, message: GENERIC_RESEND, devLink: devLink(sent.verifyUrl) };
  }
  return { ok: true, message: GENERIC_RESEND };
}

export async function loginAction(formData: FormData) {
  const next = safeRedirectPath(formData.get("next"));
  if (!(await verifyRecaptchaToken(String(formData.get("recaptchaToken") ?? "")))) redirect(`/login?error=recaptcha&next=${encodeURIComponent(next)}`);
  try {
    await signIn("credentials", { email: formData.get("email"), password: formData.get("password"), redirectTo: next });
  } catch (error) {
    if (error instanceof AuthError) {
      const code = error instanceof CredentialsSignin ? error.code : "error";
      const emailValue = String(formData.get("email") ?? "").slice(0, 200);
      redirect(`/login?error=${encodeURIComponent(code)}&next=${encodeURIComponent(next)}&email=${encodeURIComponent(emailValue)}`);
    }
    throw error;
  }
}

export async function googleSignInAction(formData: FormData) {
  await signIn("google", { redirectTo: safeRedirectPath(formData.get("next")) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

const GENERIC_RESET = "If an account exists for that address, we have emailed a reset link. It works for 1 hour.";

export async function forgotPasswordAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = email.safeParse(formData.get("email"));
  if (!parsed.success) return { ok: false, message: "Enter a valid email address." };
  const limit = await enforceRateLimit(`reset:${parsed.data}`, 3, 60 * 60);
  if (!limit.allowed) return { ok: false, message: "Too many requests. Please try again later." };
  const user = await db.user.findUnique({ where: { email: parsed.data } });
  if (user && !user.suspendedAt) {
    const sent = await sendPasswordResetLink(user);
    return { ok: true, message: GENERIC_RESET, devLink: devLink(sent.resetUrl) };
  }
  return { ok: true, message: GENERIC_RESET };
}

const resetSchema = z.object({ token: z.string().min(20).max(200), password, confirm: z.string() })
  .refine((value) => value.password === value.confirm, { message: "The passwords do not match.", path: ["confirm"] });

export async function resetPasswordAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetSchema.safeParse({ token: formData.get("token"), password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { ok: false, message: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const userId = await consumeToken("reset", parsed.data.token);
  if (!userId) return { ok: false, message: "This reset link has expired or was already used. Ask for a new one." };
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await db.user.update({
    where: { id: userId },
    // A reset proves the student owns the address, and signs out every other session.
    data: { passwordHash, emailVerified: new Date(), sessionVersion: { increment: 1 } },
  });
  await audit({ actorId: user.id, action: "account.password_reset", targetType: "User", targetId: user.id });
  return { ok: true, message: "Your password has been changed. Sign in with your new password." };
}

const changeSchema = z.object({ current: z.string().min(1), password, confirm: z.string() })
  .refine((value) => value.password === value.confirm, { message: "The passwords do not match.", path: ["confirm"] });

export async function changePasswordAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const current = await getCurrentUser();
  if (!current) return { ok: false, message: "Please sign in again." };
  const parsed = changeSchema.safeParse({ current: formData.get("current"), password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { ok: false, message: "Please check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const limit = await enforceRateLimit(`change-password:${current.id}`, 5, 15 * 60);
  if (!limit.allowed) return { ok: false, message: "Too many attempts. Please try again later." };
  const user = await db.user.findUnique({ where: { id: current.id } });
  if (!user?.passwordHash || !(await bcrypt.compare(parsed.data.current, user.passwordHash))) {
    return { ok: false, message: "Your current password is not correct.", fieldErrors: { current: "Your current password is not correct." } };
  }
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(parsed.data.password, 12), sessionVersion: { increment: 1 } } });
  await audit({ actorId: user.id, action: "account.password_changed", targetType: "User", targetId: user.id });
  return { ok: true, message: "Password changed. Please sign in again with your new password." };
}
