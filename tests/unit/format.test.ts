import { describe, expect, it } from "vitest";
import { formatNaira, nairaToKobo } from "@/lib/money";
import { dateToWatInput, formatDateTimeWat, watInputToDate } from "@/lib/time";
import { safeRedirectPath } from "@/lib/utils";

describe("money", () => {
  it("formats kobo as Naira", () => {
    expect(formatNaira(2_000_000)).toBe("₦20,000");
    expect(formatNaira(1_550_050)).toBe("₦15,500.5");
    expect(formatNaira(0)).toBe("₦0");
  });
  it("converts Naira to whole kobo", () => {
    expect(nairaToKobo(20_000)).toBe(2_000_000);
    expect(nairaToKobo(19.995)).toBe(2000);
  });
});

describe("West Africa Time", () => {
  it("reads admin input as WAT (UTC+1)", () => {
    expect(watInputToDate("2026-12-20T19:00")?.toISOString()).toBe("2026-12-20T18:00:00.000Z");
    expect(watInputToDate("2027-01-01T00:30")?.toISOString()).toBe("2026-12-31T23:30:00.000Z");
    expect(watInputToDate("not a date")).toBeNull();
  });
  it("round-trips to the input format", () => {
    expect(dateToWatInput(new Date("2026-12-20T18:00:00Z"))).toBe("2026-12-20T19:00");
  });
  it("labels displayed times as WAT", () => {
    expect(formatDateTimeWat(new Date("2026-12-20T18:00:00Z"))).toMatch(/20 Dec 2026, 7:00 pm WAT$/);
  });
});

describe("safeRedirectPath", () => {
  it("allows same-site paths only", () => {
    expect(safeRedirectPath("/learn/intro")).toBe("/learn/intro");
    expect(safeRedirectPath("//evil.example")).toBe("/dashboard");
    expect(safeRedirectPath("/\\evil.example")).toBe("/dashboard");
    expect(safeRedirectPath("https://evil.example")).toBe("/dashboard");
    expect(safeRedirectPath(null)).toBe("/dashboard");
  });
});
