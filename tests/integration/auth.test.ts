import { beforeEach, describe, expect, it, vi } from "vitest";
import { createUser, hasDatabase, resetDatabase } from "./helpers";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

const { db } = await import("@/lib/db");
const { authConfig } = await import("@/lib/auth");
const { consumeToken, sendPasswordResetLink, sendVerificationLink } = await import("@/lib/account-tokens");

type JwtParams = Parameters<typeof authConfig.callbacks.jwt>[0];
const jwt = (params: Partial<JwtParams>) => authConfig.callbacks.jwt({ token: {}, ...params } as JwtParams);
const tokenFrom = (url: string) => new URL(url).searchParams.get("token") ?? "";

describe.skipIf(!hasDatabase)("authentication", () => {
  beforeEach(resetDatabase);

  it("uses a verification link exactly once", async () => {
    const user = await createUser({ verified: false });
    const { verifyUrl, status } = await sendVerificationLink(user);
    expect(status).toBe("SENT");
    const token = tokenFrom(verifyUrl);
    expect(await consumeToken("verify", token)).toBe(user.id);
    expect(await consumeToken("verify", token)).toBeNull();
    expect(await db.emailMessage.count({ where: { userId: user.id, templateKey: "verify_email", status: "SENT" } })).toBe(1);
  });

  it("invalidates the old link when a new one is sent", async () => {
    const user = await createUser({ verified: false });
    const first = tokenFrom((await sendVerificationLink(user)).verifyUrl);
    const second = tokenFrom((await sendVerificationLink(user)).verifyUrl);
    expect(await consumeToken("verify", first)).toBeNull();
    expect(await consumeToken("verify", second)).toBe(user.id);
  });

  it("refuses expired reset links", async () => {
    const user = await createUser();
    const token = tokenFrom((await sendPasswordResetLink(user)).resetUrl);
    await db.passwordResetToken.updateMany({ where: { userId: user.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await consumeToken("reset", token)).toBeNull();
  });

  it("keeps a session while the account is unchanged", async () => {
    const user = await createUser();
    const token = await jwt({ token: {}, user: { id: user.id, role: "STUDENT", sessionVersion: 0 } });
    expect(token).toMatchObject({ id: user.id, role: "STUDENT", sv: 0 });
    expect(await jwt({ token: token! })).toMatchObject({ id: user.id });
  });

  it("ends sessions on suspension, password change and deleted accounts", async () => {
    const user = await createUser();
    const token = (await jwt({ user: { id: user.id, role: "STUDENT", sessionVersion: 0 } }))!;
    await db.user.update({ where: { id: user.id }, data: { suspendedAt: new Date() } });
    expect(await jwt({ token })).toBeNull();
    await db.user.update({ where: { id: user.id }, data: { suspendedAt: null, sessionVersion: 1 } });
    expect(await jwt({ token })).toBeNull();
    await db.user.delete({ where: { id: user.id } });
    expect(await jwt({ token: { ...token, sv: 1 } })).toBeNull();
  });

  it("picks up a role change on the next request", async () => {
    const user = await createUser();
    const token = (await jwt({ user: { id: user.id, role: "STUDENT", sessionVersion: 0 } }))!;
    await db.user.update({ where: { id: user.id }, data: { role: "INSTRUCTOR" } });
    expect(await jwt({ token })).toMatchObject({ role: "INSTRUCTOR" });
  });
});
