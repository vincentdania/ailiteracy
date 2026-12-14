import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
const { parseSetting, SETTING_DEFAULTS } = await import("@/lib/settings");

describe("settings", () => {
  it("falls back to the default when a stored value is invalid", () => {
    expect(parseSetting("community.telegramUrl", "not a url")).toBe(SETTING_DEFAULTS["community.telegramUrl"]);
    expect(parseSetting("liveClass.defaults", { platform: "SKYPE" })).toEqual(SETTING_DEFAULTS["liveClass.defaults"]);
  });
  it("accepts valid values", () => {
    expect(parseSetting("community.telegramUrl", "https://t.me/+abc")).toBe("https://t.me/+abc");
  });
  it("defaults the certificate signatory to the verified signatory", () => {
    expect(SETTING_DEFAULTS["certificate.signatory"]).toEqual({ name: "Vincent Dania", title: "Chief Executive Officer" });
  });
});
