import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createUser, hasDatabase, resetDatabase } from "./helpers";

process.env.UPLOAD_DIR = mkdtempSync(path.join(tmpdir(), "uploads-"));
let sessionUserId: string | null = null;
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw new Error(`REDIRECT:${url}`); },
  notFound: () => { throw new Error("NOT_FOUND"); },
}));
vi.mock("@/lib/auth", () => ({ auth: async () => (sessionUserId ? { user: { id: sessionUserId } } : null) }));

const { db } = await import("@/lib/db");
const { FLAGSHIP_COURSE_SLUG } = await import("@/lib/course");
const { submitQuizAction, submitAssignmentAction } = await import("@/app/actions/assessments");
const { reviewSubmissionAction } = await import("@/app/actions/admin/submissions");
const { grantQuizRetakeAction } = await import("@/app/actions/admin/users");
const { quizStatus } = await import("@/lib/assessments");
const { certificateRequirements } = await import("@/lib/certificates");

const form = (values: Record<string, string | File | (string | File)[]>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) for (const item of [value].flat()) data.append(key, item);
  return data;
};
const initial = { ok: false, message: "" };
const redirectOf = async (promise: Promise<unknown>) => {
  try { await promise; } catch (error) { const match = /^REDIRECT:(.*)$/.exec((error as Error).message); if (match) return match[1]!; throw error; }
  throw new Error("expected a redirect");
};

async function setupCourse() {
  const course = await db.course.create({ data: { slug: FLAGSHIP_COURSE_SLUG, title: "Personal AI Agents Masterclass", tagline: "t", description: "d", priceKobo: 2_000_000, isPublished: true } });
  const week = await db.module.create({ data: { courseId: course.id, title: "Deploy", weekNumber: 1, position: 1 } });
  const lesson = await db.lesson.create({ data: { courseId: course.id, moduleId: week.id, slug: "welcome", title: "Welcome", body: "Hi", position: 1 } });
  const quiz = await db.quiz.create({ data: { courseId: course.id, moduleId: week.id, slug: "week-1-quiz", title: "Week 1 quiz: Deploy", passPercent: 100, maxAttempts: 2, questions: { create: [
    { prompt: "Q1", position: 1, options: { create: [{ text: "right", isCorrect: true, position: 1 }, { text: "wrong", position: 2 }] } },
    { prompt: "Q2", position: 2, options: { create: [{ text: "right", isCorrect: true, position: 1 }, { text: "wrong", position: 2 }] } },
  ] } }, include: { questions: { include: { options: true } } } });
  const practical = await db.assignment.create({ data: { courseId: course.id, moduleId: week.id, slug: "week-1-deploy-and-test", title: "Week 1 assignment: Deploy and test", instructions: "Do it", maxFiles: 2, isRequired: true } });
  const finalProject = await db.assignment.create({ data: { courseId: course.id, moduleId: week.id, kind: "FINAL_PROJECT", slug: "final-project", title: "Final project", instructions: "Build it", position: 99 } });
  return { course, lesson, quiz, practical, finalProject };
}
type Setup = Awaited<ReturnType<typeof setupCourse>>;
const answers = (quiz: Setup["quiz"], correct: boolean) => Object.fromEntries(quiz.questions.map((question) => [`q_${question.id}`, question.options.find((option) => option.isCorrect === correct)!.id]));

async function enrolledStudent(courseId: string) {
  const student = await createUser({ name: "Chiamaka Eze" });
  await db.enrollment.create({ data: { userId: student.id, courseId } });
  return student;
}

describe.skipIf(!hasDatabase)("quizzes, assignments and certificates", () => {
  beforeEach(async () => { await resetDatabase(); sessionUserId = null; });

  it("keeps quizzes and submissions for enrolled students", async () => {
    const { quiz, practical } = await setupCourse();
    const outsider = await createUser();
    sessionUserId = outsider.id;
    expect(await redirectOf(submitQuizAction(form({ quizId: quiz.id, ...answers(quiz, true) })))).toBe("/checkout");
    expect(await redirectOf(submitAssignmentAction(form({ assignmentId: practical.id, text: "hello" })))).toBe("/checkout");
    expect(await db.quizAttempt.count()).toBe(0);
  });

  it("limits attempts, lets staff grant more, and records the pass", async () => {
    const { course, quiz } = await setupCourse();
    const student = await enrolledStudent(course.id);
    sessionUserId = student.id;
    for (let i = 0; i < 2; i++) expect(await redirectOf(submitQuizAction(form({ quizId: quiz.id, ...answers(quiz, false) })))).toMatch(/attempt=/);
    expect(await redirectOf(submitQuizAction(form({ quizId: quiz.id, ...answers(quiz, true) })))).toMatch(/error=/);
    expect((await quizStatus(student.id, quiz)).canAttempt).toBe(false);

    const admin = await createUser({ role: "ADMIN" });
    sessionUserId = admin.id;
    expect(await grantQuizRetakeAction(initial, form({ userId: student.id, quizId: quiz.id, extraAttempts: "1" }))).toMatchObject({ ok: true });
    expect(await db.auditLog.count({ where: { action: "quiz.retake_granted" } })).toBe(1);

    sessionUserId = student.id;
    await redirectOf(submitQuizAction(form({ quizId: quiz.id, ...answers(quiz, true) })));
    const status = await quizStatus(student.id, quiz);
    expect(status).toMatchObject({ passed: true, used: 3, allowed: 3, best: 100, canAttempt: false });
  });

  it("rejects a quiz with unanswered questions", async () => {
    const { course, quiz } = await setupCourse();
    sessionUserId = (await enrolledStudent(course.id)).id;
    const [first] = quiz.questions;
    expect(await redirectOf(submitQuizAction(form({ quizId: quiz.id, [`q_${first!.id}`]: first!.options[0]!.id })))).toMatch(/error=/);
    expect(await db.quizAttempt.count()).toBe(0);
  });

  it("stores checked uploads and refuses files that are not what they claim", async () => {
    const { course, practical } = await setupCourse();
    const student = await enrolledStudent(course.id);
    sessionUserId = student.id;
    const fake = new File(["<html>"], "screenshot.png", { type: "image/png" });
    expect(await redirectOf(submitAssignmentAction(form({ assignmentId: practical.id, text: "here", files: fake })))).toMatch(/error=.*PNG/);
    expect(await db.submission.count()).toBe(0);

    const notes = new File(["# What I built\nIt works."], "notes.md", { type: "text/markdown" });
    expect(await redirectOf(submitAssignmentAction(form({ assignmentId: practical.id, text: "My agent replied on Telegram.", links: "https://example.com/proof", files: notes })))).toMatch(/submitted=1/);
    const submission = await db.submission.findFirstOrThrow({ include: { files: { include: { file: true } } } });
    expect(submission.files).toHaveLength(1);
    expect(submission.files[0]!.file).toMatchObject({ ownerId: student.id, originalName: "notes.md" });
    expect(await db.emailMessage.count({ where: { templateKey: "submission_received" } })).toBe(1);
  });

  it("issues a certificate only after every requirement, including an approved final project", async () => {
    const { course, lesson, quiz, practical, finalProject } = await setupCourse();
    const student = await enrolledStudent(course.id);
    const instructor = await createUser({ role: "INSTRUCTOR" });
    sessionUserId = student.id;

    await db.lessonProgress.create({ data: { userId: student.id, lessonId: lesson.id, completedAt: new Date() } });
    await redirectOf(submitQuizAction(form({ quizId: quiz.id, ...answers(quiz, true) })));
    await redirectOf(submitAssignmentAction(form({ assignmentId: practical.id, text: "Week 1 done" })));
    await redirectOf(submitAssignmentAction(form({ assignmentId: finalProject.id, text: "My personal AI operating system", links: "https://example.com/demo" })));
    expect((await certificateRequirements(student.id, course.id)).eligible).toBe(false);
    expect(await db.certificate.count()).toBe(0);

    const finalSubmission = await db.submission.findFirstOrThrow({ where: { assignmentId: finalProject.id } });
    sessionUserId = student.id;
    await expect(reviewSubmissionAction(initial, form({ submissionId: finalSubmission.id, decision: "APPROVED", feedback: "" }))).rejects.toThrow(/permission/);

    sessionUserId = instructor.id;
    expect(await reviewSubmissionAction(initial, form({ submissionId: finalSubmission.id, decision: "CHANGES_REQUESTED", feedback: "short" }))).toMatchObject({ ok: false });
    expect(await reviewSubmissionAction(initial, form({ submissionId: finalSubmission.id, decision: "CHANGES_REQUESTED", feedback: "Please add a screenshot of the scheduled job." }))).toMatchObject({ ok: true });
    expect(await db.certificate.count()).toBe(0);

    sessionUserId = student.id;
    await redirectOf(submitAssignmentAction(form({ assignmentId: finalProject.id, text: "Added the screenshot", links: "https://example.com/demo" })));
    const second = await db.submission.findFirstOrThrow({ where: { assignmentId: finalProject.id }, orderBy: { createdAt: "desc" } });
    sessionUserId = instructor.id;
    expect(await reviewSubmissionAction(initial, form({ submissionId: finalSubmission.id, decision: "APPROVED", feedback: "" }))).toMatchObject({ ok: false });
    expect(await reviewSubmissionAction(initial, form({ submissionId: second.id, decision: "APPROVED", feedback: "Great work." }))).toMatchObject({ ok: true });

    const certificate = await db.certificate.findFirstOrThrow();
    expect(certificate).toMatchObject({ userId: student.id, recipientName: "Chiamaka Eze", courseTitle: "Personal AI Agents Masterclass", revokedAt: null });
    expect(certificate.publicId).toMatch(/^HYX-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect((await db.enrollment.findFirstOrThrow({ where: { userId: student.id } })).completedAt).not.toBeNull();
    expect(await db.emailMessage.count({ where: { templateKey: "certificate_issued" } })).toBe(1);
    expect(await db.auditLog.count({ where: { action: "submission.reviewed" } })).toBe(2);
  });
});
