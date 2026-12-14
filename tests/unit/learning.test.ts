import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
const { progressSummary, resumeLesson } = await import("@/lib/learning");
const { discountAmount, normaliseCode } = await import("@/lib/pricing");

const lesson = (id: string, isRequired = true) => ({ id, slug: id, title: id, summary: "", estimatedMinutes: 10, isRequired });
const outline = [
  { id: "w1", title: "Week 1", summary: "", outcome: "", weekNumber: 1, lessons: [lesson("a"), lesson("b")], quizzes: [], assignments: [] },
  { id: "w2", title: "Week 2", summary: "", outcome: "", weekNumber: 2, lessons: [lesson("c"), lesson("extra", false)], quizzes: [], assignments: [] },
];

describe("resume", () => {
  it("starts at the first lesson", () => expect(resumeLesson(outline, new Set(), null)?.id).toBe("a"));
  it("returns to an unfinished lesson the student last opened", () => expect(resumeLesson(outline, new Set(["a"]), "c")?.id).toBe("c"));
  it("moves on after a finished lesson", () => expect(resumeLesson(outline, new Set(["a", "b"]), "b")?.id).toBe("c"));
  it("wraps back to anything skipped", () => expect(resumeLesson(outline, new Set(["b", "c", "extra"]), "extra")?.id).toBe("a"));
  it("returns nothing when every lesson is done", () => expect(resumeLesson(outline, new Set(["a", "b", "c", "extra"]), "c")).toBeNull());
});

describe("progress", () => {
  it("counts required lessons only", () => expect(progressSummary(outline, new Set(["a", "extra"]))).toEqual({ total: 3, done: 1, percent: 33 }));
});

describe("discounts", () => {
  it("applies percentages and fixed amounts", () => {
    expect(discountAmount(2_000_000, { kind: "PERCENT", value: 25 })).toBe(500_000);
    expect(discountAmount(2_000_000, { kind: "FIXED", value: 300_000 })).toBe(300_000);
  });
  it("never discounts below zero", () => expect(discountAmount(2_000_000, { kind: "FIXED", value: 9_000_000 })).toBe(2_000_000));
  it("keeps a paid balance above Paystack's ₦50 minimum", () => expect(discountAmount(2_000_000, { kind: "FIXED", value: 1_999_000 })).toBe(1_995_000));
  it("normalises typed codes", () => expect(normaliseCode(" launch 25 ")).toBe("LAUNCH25"));
});
