"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertPermission } from "@/lib/guards";
import { audit } from "@/lib/audit";

export type AdminActionState = { ok: boolean; message: string };

const roleSchema = z.object({ userId: z.string().min(1), role: z.enum(["STUDENT", "INSTRUCTOR", "ADMIN"]) });

export async function setUserRoleAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("users.manageRoles");
  const parsed = roleSchema.safeParse({ userId: formData.get("userId"), role: formData.get("role") });
  if (!parsed.success) return { ok: false, message: "Choose a valid role." };
  const { userId, role } = parsed.data;
  if (userId === actor.id) return { ok: false, message: "You can't change your own role. Ask another admin." };
  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target) return { ok: false, message: "That account no longer exists." };
  if (target.role === role) return { ok: true, message: "No change." };
  await db.user.update({ where: { id: userId }, data: { role, sessionVersion: { increment: 1 } } });
  await audit({ actorId: actor.id, action: "user.role_changed", targetType: "User", targetId: userId, details: { from: target.role, to: role } });
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true, message: `Role changed to ${role.toLowerCase()}. They will need to sign in again.` };
}

const suspendSchema = z.object({ userId: z.string().min(1), reason: z.string().trim().min(3, "Give a short reason.").max(500) });

export async function suspendUserAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("students.manage");
  const parsed = suspendSchema.safeParse({ userId: formData.get("userId"), reason: formData.get("reason") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  const { userId, reason } = parsed.data;
  if (userId === actor.id) return { ok: false, message: "You can't suspend your own account." };
  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target) return { ok: false, message: "That account no longer exists." };
  if (target.role === "ADMIN") return { ok: false, message: "Change this admin's role first, then suspend the account." };
  await db.user.update({ where: { id: userId }, data: { suspendedAt: new Date(), suspendedReason: reason, sessionVersion: { increment: 1 } } });
  await audit({ actorId: actor.id, action: "user.suspended", targetType: "User", targetId: userId, details: { reason } });
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true, message: "Account suspended and signed out everywhere." };
}

export async function reinstateUserAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("students.manage");
  const userId = String(formData.get("userId") ?? "");
  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target) return { ok: false, message: "That account no longer exists." };
  await db.user.update({ where: { id: userId }, data: { suspendedAt: null, suspendedReason: null } });
  await audit({ actorId: actor.id, action: "user.reinstated", targetType: "User", targetId: userId });
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true, message: "Account reinstated. They can sign in again." };
}

const retakeSchema = z.object({ userId: z.string().min(1), quizId: z.string().min(1), extraAttempts: z.coerce.number().int().min(1, "Give at least 1 attempt.").max(5, "Give at most 5 at a time.") });

/** Gives a student extra attempts on a quiz. Grants add up: each one raises the total. */
export async function grantQuizRetakeAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("students.manage");
  const parsed = retakeSchema.safeParse({ userId: formData.get("userId"), quizId: formData.get("quizId"), extraAttempts: formData.get("extraAttempts") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  const { userId, quizId, extraAttempts } = parsed.data;
  const [target, quiz] = await Promise.all([db.user.findUnique({ where: { id: userId } }), db.quiz.findUnique({ where: { id: quizId } })]);
  if (!target || !quiz) return { ok: false, message: "That student or quiz no longer exists." };
  const grant = await db.quizRetakeGrant.upsert({
    where: { quizId_userId: { quizId, userId } },
    create: { quizId, userId, extraAttempts, grantedById: actor.id },
    update: { extraAttempts: { increment: extraAttempts }, grantedById: actor.id },
  });
  await audit({ actorId: actor.id, action: "quiz.retake_granted", targetType: "User", targetId: userId, details: { quizId, quiz: quiz.title, added: extraAttempts, totalExtra: grant.extraAttempts } });
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true, message: `Added ${extraAttempts} attempt${extraAttempts === 1 ? "" : "s"} on ${quiz.title}.` };
}
