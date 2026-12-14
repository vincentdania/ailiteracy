import { describe, expect, it } from "vitest";
import { can, PERMISSIONS } from "@/lib/permissions";

describe("permissions", () => {
  it("never grants admin features to students", () => {
    for (const permission of Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[]) {
      expect(can("STUDENT", permission)).toBe(false);
    }
  });
  it("gives admins every permission", () => {
    for (const permission of Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[]) {
      expect(can("ADMIN", permission)).toBe(true);
    }
  });
  it("lets instructors teach but not touch money, settings or roles", () => {
    expect(can("INSTRUCTOR", "submissions.review")).toBe(true);
    expect(can("INSTRUCTOR", "liveClasses.manage")).toBe(true);
    expect(can("INSTRUCTOR", "payments.view")).toBe(false);
    expect(can("INSTRUCTOR", "pricing.manage")).toBe(false);
    expect(can("INSTRUCTOR", "settings.manage")).toBe(false);
    expect(can("INSTRUCTOR", "users.manageRoles")).toBe(false);
  });
  it("denies a missing role", () => {
    expect(can(null, "admin.access")).toBe(false);
  });
});
