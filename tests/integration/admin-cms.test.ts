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
const verifyAndApply = vi.fn();
vi.mock("@/lib/payments/orders", async (original) => ({ ...(await original<typeof import("@/lib/payments/orders")>()), verifyAndApply: (reference: string) => verifyAndApply(reference) }));

const { db } = await import("@/lib/db");
const { FLAGSHIP_COURSE_SLUG } = await import("@/lib/course");
const content = await import("@/app/actions/admin/content");
const commerce = await import("@/app/actions/admin/commerce");
const emails = await import("@/app/actions/admin/emails");
const { quoteCourse } = await import("@/lib/pricing");
const { resolveTemplate } = await import("@/lib/email/send");
const { hasCourseAccess } = await import("@/lib/learning");

const form = (values: Record<string, string | File>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
const initial = { ok: false, message: "" };
const redirectOf = async (promise: Promise<unknown>) => {
  try { await promise; } catch (error) { const match = /^REDIRECT:(.*)$/.exec((error as Error).message); if (match) return match[1]!; throw error; }
  throw new Error("expected a redirect");
};

async function setup() {
  const course = await db.course.create({ data: { slug: FLAGSHIP_COURSE_SLUG, title: "Personal AI Agents Masterclass", tagline: "Build agents", description: "A course", priceKobo: 2_000_000, isPublished: true } });
  const week = await db.module.create({ data: { courseId: course.id, title: "Deploy", weekNumber: 1, position: 1 } });
  const admin = await createUser({ role: "ADMIN" });
  const instructor = await createUser({ role: "INSTRUCTOR" });
  const student = await createUser({ name: "Chiamaka Eze" });
  return { course, week, admin, instructor, student };
}

const lessonForm = (moduleId: string, overrides: Record<string, string> = {}) => form({ moduleId, slug: "talk-to-your-agent", title: "Talk to your agent", summary: "First chat", body: "## Hello\n\nSay hi.", estimatedMinutes: "10", position: "1", isPublished: "on", isRequired: "on", ...overrides });

describe.skipIf(!hasDatabase)("admin content editing", () => {
  beforeEach(async () => { await resetDatabase(); sessionUserId = null; });

  it("is for admins only", async () => {
    const { week, instructor } = await setup();
    sessionUserId = instructor.id;
    await expect(content.saveLessonAction(initial, lessonForm(week.id))).rejects.toThrow(/permission/);
  });

  it("creates, edits and safely deletes lessons", async () => {
    const { week, admin, student } = await setup();
    sessionUserId = admin.id;
    expect(await content.saveLessonAction(initial, lessonForm(week.id, { slug: "Bad Slug!" }))).toMatchObject({ ok: false });
    const location = await redirectOf(content.saveLessonAction(initial, lessonForm(week.id)));
    const lesson = await db.lesson.findFirstOrThrow();
    expect(location).toBe(`/admin/content/lessons/${lesson.id}?saved=1`);
    expect(await content.saveLessonAction(initial, lessonForm(week.id, { slug: "talk-to-your-agent", title: "Copy" }))).toMatchObject({ ok: false, message: expect.stringMatching(/already uses/) });

    expect(await content.saveLessonAction(initial, lessonForm(week.id, { id: lesson.id, title: "Talk to your agent (updated)", body: "## Hello again\r\n\r\nWindows line endings.", isPublished: "" }))).toMatchObject({ ok: true, message: expect.stringMatching(/hidden/) });
    const updated = await db.lesson.findUniqueOrThrow({ where: { id: lesson.id } });
    expect(updated).toMatchObject({ title: "Talk to your agent (updated)", isPublished: false, body: "## Hello again\n\nWindows line endings." });

    await db.lessonProgress.create({ data: { userId: student.id, lessonId: lesson.id } });
    expect(await content.deleteLessonAction(initial, form({ id: lesson.id }))).toMatchObject({ ok: false, message: expect.stringMatching(/hide it instead/) });
    await db.lessonProgress.deleteMany();
    expect(await redirectOf(content.deleteLessonAction(initial, form({ id: lesson.id })))).toBe("/admin/content?deleted=1");
    expect(await db.auditLog.count({ where: { action: { startsWith: "lesson." } } })).toBe(3);
  });

  it("adds link and file resources, refusing disguised files", async () => {
    const { week, admin } = await setup();
    sessionUserId = admin.id;
    await redirectOf(content.saveLessonAction(initial, lessonForm(week.id)));
    const lesson = await db.lesson.findFirstOrThrow();
    expect(await content.addLessonResourceAction(initial, form({ lessonId: lesson.id, title: "Slides", url: "http://insecure.example" }))).toMatchObject({ ok: false });
    expect(await content.addLessonResourceAction(initial, form({ lessonId: lesson.id, title: "Slides", url: "https://example.com/slides" }))).toMatchObject({ ok: true });
    expect(await content.addLessonResourceAction(initial, form({ lessonId: lesson.id, title: "Cheat sheet", file: new File(["not a pdf"], "sheet.pdf") }))).toMatchObject({ ok: false });
    expect(await content.addLessonResourceAction(initial, form({ lessonId: lesson.id, title: "Cheat sheet", file: new File(["%PDF-1.7\nhello"], "sheet.pdf") }))).toMatchObject({ ok: true });
    const resources = await db.resource.findMany({ orderBy: { position: "asc" }, include: { file: true } });
    expect(resources.map((resource) => resource.kind)).toEqual(["LINK", "FILE"]);
    expect(resources[1]!.file).toMatchObject({ purpose: "RESOURCE", mimeType: "application/pdf" });
  });

  it("edits quiz questions in place so past answers keep their option ids", async () => {
    const { course, week, admin } = await setup();
    const quiz = await db.quiz.create({ data: { courseId: course.id, moduleId: week.id, slug: "week-1-quiz", title: "Week 1 quiz", maxAttempts: 3 } });
    sessionUserId = admin.id;
    expect(await content.saveQuestionAction(initial, form({ quizId: quiz.id, prompt: "Which file holds memory?", option_0: "MEMORY.md", option_1: "SOUL.md", option_2: "", correct: "2" }))).toMatchObject({ ok: false, message: expect.stringMatching(/correct/) });
    expect(await content.saveQuestionAction(initial, form({ quizId: quiz.id, prompt: "Which file holds memory?", option_0: "MEMORY.md", option_1: "SOUL.md", correct: "0" }))).toMatchObject({ ok: true });
    const question = await db.quizQuestion.findFirstOrThrow({ include: { options: { orderBy: { position: "asc" } } } });
    const [memory, soul] = question.options;

    expect(await content.saveQuestionAction(initial, form({ quizId: quiz.id, questionId: question.id, prompt: "Which file holds long-term memory?", optionId_0: memory!.id, option_0: "MEMORY.md", optionId_1: soul!.id, option_1: "", option_2: "USER.md", correct: "0" }))).toMatchObject({ ok: true });
    const options = await db.quizOption.findMany({ where: { questionId: question.id }, orderBy: { position: "asc" } });
    expect(options.map((option) => option.text)).toEqual(["MEMORY.md", "USER.md"]);
    expect(options[0]!.id).toBe(memory!.id);
    expect(options.filter((option) => option.isCorrect)).toHaveLength(1);

    expect(await content.saveQuizAction(initial, form({ id: quiz.id, title: "Week 1 quiz", description: "", passPercent: "80", maxAttempts: "", isPublished: "on", isRequired: "on" }))).toMatchObject({ ok: true });
    expect((await db.quiz.findUniqueOrThrow({ where: { id: quiz.id } })).maxAttempts).toBeNull();
    await content.deleteQuestionAction(form({ questionId: question.id }));
    expect(await db.quizQuestion.count()).toBe(0);
  });

  it("keeps the final project required", async () => {
    const { course, admin } = await setup();
    const final = await db.assignment.create({ data: { courseId: course.id, kind: "FINAL_PROJECT", slug: "final-project", title: "Final project", instructions: "Build it", isRequired: true } });
    sessionUserId = admin.id;
    expect(await content.saveAssignmentAction(initial, form({ id: final.id, title: "Final project", instructions: "Build your personal AI operating system.", maxFiles: "8", isPublished: "on" }))).toMatchObject({ ok: false, message: expect.stringMatching(/at least one way/) });
    expect(await content.saveAssignmentAction(initial, form({ id: final.id, title: "Final project", instructions: "Build your personal AI operating system.", maxFiles: "8", allowText: "on", isPublished: "on" }))).toMatchObject({ ok: true });
    expect(await db.assignment.findUniqueOrThrow({ where: { id: final.id } })).toMatchObject({ isRequired: true, allowLinks: false, maxFiles: 8 });
  });
});

describe.skipIf(!hasDatabase)("pricing, payments and access", () => {
  beforeEach(async () => { await resetDatabase(); sessionUserId = null; verifyAndApply.mockReset(); });

  it("changes the price for new checkouts and validates discounts", async () => {
    const { course, admin, instructor } = await setup();
    sessionUserId = instructor.id;
    await expect(commerce.setCoursePriceAction(initial, form({ naira: "25000" }))).rejects.toThrow(/permission/);
    sessionUserId = admin.id;
    expect(await commerce.setCoursePriceAction(initial, form({ naira: "10" }))).toMatchObject({ ok: false });
    expect(await commerce.setCoursePriceAction(initial, form({ naira: "₦25,000" }))).toMatchObject({ ok: true });
    expect((await db.course.findUniqueOrThrow({ where: { id: course.id } })).priceKobo).toBe(2_500_000);

    const discount = (values: Record<string, string>) => commerce.saveDiscountAction(initial, form({ name: "Launch", code: "", kind: "PERCENT", value: "20", startsAt: "", endsAt: "", maxRedemptions: "", isActive: "on", ...values }));
    expect(await discount({ value: "120" })).toMatchObject({ ok: false });
    expect(await discount({ code: "x" })).toMatchObject({ ok: false });
    expect(await discount({ startsAt: "2026-12-20T10:00", endsAt: "2026-12-19T10:00" })).toMatchObject({ ok: false });
    expect(await discount({ code: "launch 20" })).toMatchObject({ ok: true, message: expect.stringMatching(/LAUNCH20/) });
    expect(await discount({ name: "Other", code: "LAUNCH20" })).toMatchObject({ ok: false, message: expect.stringMatching(/already used/) });
    expect(await discount({ name: "Naira off", code: "SAVE5K", kind: "FIXED", value: "5000" })).toMatchObject({ ok: true });
    expect((await db.discount.findUniqueOrThrow({ where: { code: "SAVE5K" } })).value).toBe(500_000);

    const quote = await quoteCourse(await db.course.findUniqueOrThrow({ where: { id: course.id } }), "LAUNCH20");
    expect(quote).toMatchObject({ listPriceKobo: 2_500_000, discountKobo: 500_000, amountKobo: 2_000_000 });
  });

  it("re-verifies a pending order only through Paystack", async () => {
    const { course, admin, student } = await setup();
    const order = await db.order.create({ data: { userId: student.id, courseId: course.id, reference: "HYX-TEST-1", listPriceKobo: 2_000_000, amountKobo: 2_000_000 } });
    sessionUserId = admin.id;
    verifyAndApply.mockResolvedValueOnce({ outcome: "mismatch", order });
    expect(await commerce.reverifyOrderAction(initial, form({ orderId: order.id }))).toMatchObject({ ok: false, message: expect.stringMatching(/NOT granted/) });
    verifyAndApply.mockResolvedValueOnce({ outcome: "granted", order });
    expect(await commerce.reverifyOrderAction(initial, form({ orderId: order.id }))).toMatchObject({ ok: true });
    expect(verifyAndApply).toHaveBeenCalledWith("HYX-TEST-1");
    expect(await db.auditLog.count({ where: { action: "order.reverified" } })).toBe(2);
  });

  it("grants and revokes access by hand, with a reason", async () => {
    const { course, admin, student } = await setup();
    sessionUserId = admin.id;
    expect(await commerce.grantEnrollmentAction(initial, form({ userId: student.id, reason: "" }))).toMatchObject({ ok: false });
    expect(await commerce.grantEnrollmentAction(initial, form({ userId: student.id, reason: "Scholarship", notify: "on" }))).toMatchObject({ ok: true });
    const studentUser = { id: student.id, name: student.name, email: student.email, role: student.role, image: null };
    expect(await hasCourseAccess(studentUser, course.id)).toBe(true);
    expect(await db.emailMessage.count({ where: { templateKey: "enrolment", userId: student.id } })).toBe(1);
    expect(await commerce.revokeEnrollmentAction(initial, form({ userId: student.id, reason: "Refunded" }))).toMatchObject({ ok: true });
    expect(await hasCourseAccess(studentUser, course.id)).toBe(false);
    expect(await commerce.grantEnrollmentAction(initial, form({ userId: student.id, reason: "Re-enrolled" }))).toMatchObject({ ok: true });
    expect(await db.enrollment.count()).toBe(1);
    expect((await db.auditLog.findMany({ where: { action: { startsWith: "enrollment." } }, orderBy: { createdAt: "asc" } })).map((row) => row.action)).toEqual(["enrollment.granted", "enrollment.revoked", "enrollment.granted"]);
  });

  it("revokes and reinstates certificates", async () => {
    const { course, admin, student } = await setup();
    const certificate = await db.certificate.create({ data: { publicId: "HYX-2345-6789", userId: student.id, courseId: course.id, recipientName: student.name, courseTitle: course.title, completedAt: new Date(), signatoryName: "Vincent Dania", signatoryTitle: "Chief Executive Officer" } });
    sessionUserId = admin.id;
    expect(await commerce.revokeCertificateAction(initial, form({ id: certificate.id, reason: "x" }))).toMatchObject({ ok: false });
    expect(await commerce.revokeCertificateAction(initial, form({ id: certificate.id, reason: "Plagiarised final project" }))).toMatchObject({ ok: true });
    expect((await db.certificate.findUniqueOrThrow({ where: { id: certificate.id } })).revokedAt).not.toBeNull();
    expect(await commerce.reinstateCertificateAction(initial, form({ id: certificate.id }))).toMatchObject({ ok: true });
    expect(await db.certificate.findUniqueOrThrow({ where: { id: certificate.id } })).toMatchObject({ revokedAt: null, revokedReason: null });
  });
});

describe.skipIf(!hasDatabase)("email templates", () => {
  beforeEach(async () => { await resetDatabase(); sessionUserId = null; });

  it("saves overrides, refuses unknown placeholders, keeps account emails on, and resets", async () => {
    const { admin } = await setup();
    sessionUserId = admin.id;
    expect(await emails.saveEmailTemplateAction(initial, form({ key: "welcome", subject: "Hi {{name}}", body: "Welcome {{firstName}}!" }))).toMatchObject({ ok: false, message: expect.stringMatching(/firstName/) });
    expect(await emails.saveEmailTemplateAction(initial, form({ key: "recording_available", subject: "New recording: {{title}}", body: "Hi {{name}}, it's ready.\n\n[Watch]({{recordingPageUrl}})" }))).toMatchObject({ ok: true, message: expect.stringMatching(/switched off/) });
    expect(await resolveTemplate("recording_available")).toMatchObject({ subject: "New recording: {{title}}", enabled: false });
    expect(await emails.saveEmailTemplateAction(initial, form({ key: "password_reset", subject: "Reset your password", body: "Hi {{name}}, [reset]({{resetUrl}})" }))).toMatchObject({ ok: true });
    expect((await resolveTemplate("password_reset")).enabled).toBe(true);
    expect(await emails.resetEmailTemplateAction(initial, form({ key: "recording_available" }))).toMatchObject({ ok: true });
    expect((await resolveTemplate("recording_available")).enabled).toBe(true);
    expect(await emails.sendTestEmailAction(initial, form({ key: "welcome" }))).toMatchObject({ ok: true, message: expect.stringContaining(admin.email) });
    await expect(emails.saveEmailTemplateAction(initial, form({ key: "not_a_template", subject: "x", body: "y" }))).resolves.toMatchObject({ ok: false });
  });
});
