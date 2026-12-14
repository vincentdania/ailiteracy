import { describe, expect, it } from "vitest";
import { assignmentRequirementMet, gradeQuiz } from "@/lib/assessments";
import { newCertificateId, normaliseCertificateId } from "@/lib/certificates";

const questions = [
  { id: "q1", options: [{ id: "a", isCorrect: true }, { id: "b", isCorrect: false }] },
  { id: "q2", options: [{ id: "c", isCorrect: false }, { id: "d", isCorrect: true }] },
  { id: "q3", options: [{ id: "e", isCorrect: true }, { id: "f", isCorrect: false }] },
];

describe("gradeQuiz", () => {
  it("scores and passes at the threshold", () => {
    const result = gradeQuiz(questions, { q1: "a", q2: "d", q3: "f" }, 66);
    expect(result).toMatchObject({ correctCount: 2, totalCount: 3, scorePercent: 67, passed: true });
  });
  it("fails below the threshold and ignores options from other questions", () => {
    const result = gradeQuiz(questions, { q1: "d", q2: "d" }, 70);
    expect(result.correctCount).toBe(1);
    expect(result.results[0]).toEqual({ questionId: "q1", chosenOptionId: null, correct: false });
    expect(result.passed).toBe(false);
  });
  it("never passes an empty quiz", () => {
    expect(gradeQuiz([], {}, 0).passed).toBe(false);
  });
});

describe("assignmentRequirementMet", () => {
  it("counts a weekly assignment once submitted, unless changes were requested", () => {
    expect(assignmentRequirementMet("PRACTICAL", "SUBMITTED")).toBe(true);
    expect(assignmentRequirementMet("PRACTICAL", "CHANGES_REQUESTED")).toBe(false);
    expect(assignmentRequirementMet("PRACTICAL", undefined)).toBe(false);
  });
  it("counts the final project only when approved", () => {
    expect(assignmentRequirementMet("FINAL_PROJECT", "SUBMITTED")).toBe(false);
    expect(assignmentRequirementMet("FINAL_PROJECT", "APPROVED")).toBe(true);
  });
});

describe("certificate IDs", () => {
  it("generates readable IDs that round-trip", () => {
    for (let i = 0; i < 50; i++) {
      const id = newCertificateId();
      expect(id).toMatch(/^HYX-[2-9A-HJKMNP-TV-Z]{4}-[2-9A-HJKMNP-TV-Z]{4}$/);
      expect(normaliseCertificateId(id)).toBe(id);
    }
  });
  it("accepts what people type and rejects nonsense", () => {
    expect(normaliseCertificateId(" hyx 7k3m 9qpd ")).toBe("HYX-7K3M-9QPD");
    expect(normaliseCertificateId("7K3M9QPD")).toBe("HYX-7K3M-9QPD");
    expect(normaliseCertificateId("HYX-0000-0000")).toBeNull();
    expect(normaliseCertificateId("HYX-7K3M")).toBeNull();
    expect(normaliseCertificateId(undefined)).toBeNull();
  });
});
