import { beforeEach, describe, expect, it, vi } from "vitest";
import { createUser, hasDatabase, resetDatabase } from "./helpers";

let sessionUserId: string | null = null;
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("@/lib/auth", () => ({ auth: async () => (sessionUserId ? { user: { id: sessionUserId } } : null) }));

const { db } = await import("@/lib/db");
const { setUserRoleAction, suspendUserAction, reinstateUserAction } = await import("@/app/actions/admin/users");

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
const initial = { ok: false, message: "" };

describe.skipIf(!hasDatabase)("admin people management", () => {
  beforeEach(async () => { await resetDatabase(); sessionUserId = null; });

  it("rejects students and signed-out visitors", async () => {
    const student = await createUser();
    const other = await createUser();
    await expect(suspendUserAction(initial, form({ userId: other.id, reason: "spam" }))).rejects.toThrow(/permission/);
    sessionUserId = student.id;
    await expect(setUserRoleAction(initial, form({ userId: student.id, role: "ADMIN" }))).rejects.toThrow(/permission/);
    expect((await db.user.findUniqueOrThrow({ where: { id: student.id } })).role).toBe("STUDENT");
  });

  it("does not let instructors change roles", async () => {
    const instructor = await createUser({ role: "INSTRUCTOR" });
    const student = await createUser();
    sessionUserId = instructor.id;
    await expect(setUserRoleAction(initial, form({ userId: student.id, role: "ADMIN" }))).rejects.toThrow(/permission/);
  });

  it("changes a role, ends the person's sessions and records it", async () => {
    const admin = await createUser({ role: "ADMIN" });
    const student = await createUser();
    sessionUserId = admin.id;
    const result = await setUserRoleAction(initial, form({ userId: student.id, role: "INSTRUCTOR" }));
    expect(result.ok).toBe(true);
    const updated = await db.user.findUniqueOrThrow({ where: { id: student.id } });
    expect(updated).toMatchObject({ role: "INSTRUCTOR", sessionVersion: 1 });
    expect(await db.auditLog.findFirst({ where: { action: "user.role_changed", targetId: student.id, actorId: admin.id } })).not.toBeNull();
  });

  it("stops admins changing their own role or suspending themselves", async () => {
    const admin = await createUser({ role: "ADMIN" });
    sessionUserId = admin.id;
    expect((await setUserRoleAction(initial, form({ userId: admin.id, role: "STUDENT" }))).ok).toBe(false);
    expect((await suspendUserAction(initial, form({ userId: admin.id, reason: "test" }))).ok).toBe(false);
    expect(await db.user.findUniqueOrThrow({ where: { id: admin.id } })).toMatchObject({ role: "ADMIN", suspendedAt: null });
  });

  it("suspends and reinstates a student", async () => {
    const admin = await createUser({ role: "ADMIN" });
    const student = await createUser();
    sessionUserId = admin.id;
    expect((await suspendUserAction(initial, form({ userId: student.id, reason: "Shared paid content" }))).ok).toBe(true);
    expect(await db.user.findUniqueOrThrow({ where: { id: student.id } })).toMatchObject({ suspendedReason: "Shared paid content", sessionVersion: 1 });
    expect((await reinstateUserAction(initial, form({ userId: student.id }))).ok).toBe(true);
    expect((await db.user.findUniqueOrThrow({ where: { id: student.id } })).suspendedAt).toBeNull();
    expect(await db.auditLog.count({ where: { targetId: student.id } })).toBe(2);
  });

  it("will not suspend another admin directly", async () => {
    const admin = await createUser({ role: "ADMIN" });
    const otherAdmin = await createUser({ role: "ADMIN" });
    sessionUserId = admin.id;
    expect((await suspendUserAction(initial, form({ userId: otherAdmin.id, reason: "test" }))).ok).toBe(false);
  });
});
