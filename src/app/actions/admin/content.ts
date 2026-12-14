"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { AdminActionState } from "@/app/actions/admin/users";
import { audit } from "@/lib/audit";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { assertPermission } from "@/lib/guards";
import { storeUpload, UploadError } from "@/lib/uploads";

const slugSchema = z.string().trim().toLowerCase().min(3, "The web address needs at least 3 characters.").max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lower-case letters, numbers and single hyphens in the web address.");
const flag = (data: FormData, name: string) => data.get(name) === "on";
const fail = (error: z.ZodError) => ({ ok: false, message: error.issues[0]?.message ?? "Check the form." });

function revalidateCourse(paths: string[] = []) {
  for (const path of ["/admin/content", "/learn", "/dashboard", "/", ...paths]) revalidatePath(path);
}

async function course() {
  const found = await getFlagshipCourse();
  if (!found) throw new Error("The course has not been set up.");
  return found;
}

// ── Course details ──────────────────────────────────────────────────────────

const courseSchema = z.object({
  title: z.string().trim().min(5).max(120),
  tagline: z.string().trim().min(5).max(200),
  description: z.string().trim().min(20, "Write at least a sentence for the description.").max(4000),
});

export async function saveCourseAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("content.manage");
  const parsed = courseSchema.safeParse({ title: formData.get("title"), tagline: formData.get("tagline"), description: formData.get("description") });
  if (!parsed.success) return fail(parsed.error);
  const current = await course();
  await db.course.update({ where: { id: current.id }, data: parsed.data });
  await audit({ actorId: actor.id, action: "course.updated", targetType: "Course", targetId: current.id, details: { fields: Object.keys(parsed.data) } });
  revalidateCourse();
  return { ok: true, message: "Course details saved." };
}

// ── Weeks ───────────────────────────────────────────────────────────────────

const moduleSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().trim().min(3, "Give the week a title.").max(120),
  summary: z.string().trim().max(600),
  outcome: z.string().trim().max(400),
});

export async function saveModuleAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("content.manage");
  const parsed = moduleSchema.safeParse({ id: formData.get("id"), title: formData.get("title"), summary: formData.get("summary") ?? "", outcome: formData.get("outcome") ?? "" });
  if (!parsed.success) return fail(parsed.error);
  const { id, ...data } = parsed.data;
  const current = await course();
  const updated = await db.module.updateMany({ where: { id, courseId: current.id }, data: { ...data, isPublished: flag(formData, "isPublished") } });
  if (!updated.count) return { ok: false, message: "That week no longer exists." };
  await audit({ actorId: actor.id, action: "module.updated", targetType: "Module", targetId: id, details: { title: data.title, published: flag(formData, "isPublished") } });
  revalidateCourse();
  return { ok: true, message: "Week saved." };
}

// ── Lessons ─────────────────────────────────────────────────────────────────

const lessonSchema = z.object({
  id: z.string().max(40).optional(),
  moduleId: z.string().min(1, "Choose a week.").max(40),
  slug: slugSchema,
  title: z.string().trim().min(3, "Give the lesson a title.").max(160),
  summary: z.string().trim().max(400),
  body: z.string().max(200_000, "The lesson is too long. Split it into two lessons."),
  estimatedMinutes: z.coerce.number().int().min(1).max(240),
  position: z.coerce.number().int().min(1).max(999),
});

export async function saveLessonAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("content.manage");
  const parsed = lessonSchema.safeParse({
    id: formData.get("id") || undefined,
    moduleId: formData.get("moduleId"),
    slug: formData.get("slug"),
    title: formData.get("title"),
    summary: formData.get("summary") ?? "",
    body: String(formData.get("body") ?? "").replace(/\r\n/g, "\n"),
    estimatedMinutes: formData.get("estimatedMinutes"),
    position: formData.get("position"),
  });
  if (!parsed.success) return fail(parsed.error);
  const { id, ...input } = parsed.data;
  const current = await course();
  const weekModule = await db.module.findFirst({ where: { id: input.moduleId, courseId: current.id }, select: { id: true } });
  if (!weekModule) return { ok: false, message: "Choose a week." };
  const clash = await db.lesson.findFirst({ where: { courseId: current.id, slug: input.slug, ...(id ? { id: { not: id } } : {}) }, select: { id: true } });
  if (clash) return { ok: false, message: "Another lesson already uses that web address." };
  const data = { ...input, isPublished: flag(formData, "isPublished"), isRequired: flag(formData, "isRequired") };

  if (!id) {
    const lesson = await db.lesson.create({ data: { ...data, courseId: current.id } });
    await audit({ actorId: actor.id, action: "lesson.created", targetType: "Lesson", targetId: lesson.id, details: { title: lesson.title, slug: lesson.slug } });
    revalidateCourse();
    redirect(`/admin/content/lessons/${lesson.id}?saved=1`);
  }
  const existing = await db.lesson.findFirst({ where: { id, courseId: current.id } });
  if (!existing) return { ok: false, message: "That lesson no longer exists." };
  await db.lesson.update({ where: { id }, data });
  await audit({ actorId: actor.id, action: "lesson.updated", targetType: "Lesson", targetId: id, details: { title: data.title, slug: data.slug, published: data.isPublished, ...(existing.slug !== data.slug ? { previousSlug: existing.slug } : {}) } });
  revalidateCourse([`/learn/${existing.slug}`, `/learn/${data.slug}`, `/admin/content/lessons/${id}`]);
  return { ok: true, message: data.isPublished ? "Lesson saved and visible to students." : "Lesson saved as hidden." };
}

/** Lessons with student progress are hidden rather than deleted, so nobody's record changes. */
export async function deleteLessonAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("content.manage");
  const id = z.string().min(1).max(40).parse(formData.get("id"));
  const lesson = await db.lesson.findUnique({ where: { id }, include: { _count: { select: { progress: true } } } });
  if (!lesson) return { ok: false, message: "That lesson no longer exists." };
  if (lesson._count.progress > 0) return { ok: false, message: `${lesson._count.progress} students have opened this lesson, so it can't be deleted. Untick "Visible to students" to hide it instead.` };
  await db.lesson.delete({ where: { id } });
  await audit({ actorId: actor.id, action: "lesson.deleted", targetType: "Lesson", targetId: id, details: { title: lesson.title, slug: lesson.slug } });
  revalidateCourse();
  redirect("/admin/content?deleted=1");
}

// ── Lesson resources ────────────────────────────────────────────────────────

const resourceSchema = z.object({ lessonId: z.string().min(1).max(40), title: z.string().trim().min(2, "Give the resource a title.").max(140), description: z.string().trim().max(400), url: z.string().trim().max(500) });

/** Adds a link or an uploaded file (PDF, image, ZIP, Markdown or text, up to 10 MB) to a lesson. */
export async function addLessonResourceAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("content.manage");
  const parsed = resourceSchema.safeParse({ lessonId: formData.get("lessonId"), title: formData.get("title"), description: formData.get("description") ?? "", url: formData.get("url") ?? "" });
  if (!parsed.success) return fail(parsed.error);
  const { lessonId, title, description, url } = parsed.data;
  const file = formData.get("file");
  const hasFile = file instanceof File && file.size > 0;
  if (!hasFile && !url) return { ok: false, message: "Paste a link or choose a file." };
  if (hasFile && url) return { ok: false, message: "Add either a link or a file, not both." };
  if (url && !/^https:\/\//i.test(url)) return { ok: false, message: "Links must start with https://." };
  const lesson = await db.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson) return { ok: false, message: "That lesson no longer exists." };
  let fileId: string | null = null;
  if (hasFile) {
    try {
      fileId = (await storeUpload(file, { ownerId: actor.id, purpose: "RESOURCE" })).id;
    } catch (error) {
      if (error instanceof UploadError) return { ok: false, message: error.message };
      throw error;
    }
  }
  const position = await db.resource.count({ where: { lessonId } });
  const resource = await db.resource.create({ data: { courseId: lesson.courseId, lessonId, kind: hasFile ? "FILE" : "LINK", title, description, url: url || null, fileId, position } });
  await audit({ actorId: actor.id, action: "lesson.resource_added", targetType: "Lesson", targetId: lessonId, details: { resourceId: resource.id, title, kind: resource.kind } });
  revalidateCourse([`/learn/${lesson.slug}`, `/admin/content/lessons/${lessonId}`]);
  return { ok: true, message: "Resource added." };
}

export async function removeLessonResourceAction(formData: FormData) {
  const actor = await assertPermission("content.manage");
  const resourceId = z.string().min(1).max(40).parse(formData.get("resourceId"));
  const resource = await db.resource.findUnique({ where: { id: resourceId }, include: { lesson: { select: { id: true, slug: true } } } });
  if (!resource?.lesson) return;
  // The uploaded file row stays (it may be referenced in the audit log); only the link to the lesson goes.
  await db.resource.delete({ where: { id: resource.id } });
  await audit({ actorId: actor.id, action: "lesson.resource_removed", targetType: "Lesson", targetId: resource.lesson.id, details: { title: resource.title } });
  revalidateCourse([`/learn/${resource.lesson.slug}`, `/admin/content/lessons/${resource.lesson.id}`]);
}

// ── Quizzes ─────────────────────────────────────────────────────────────────

const quizSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(1000),
  passPercent: z.coerce.number().int().min(1, "The pass mark is at least 1%.").max(100),
  maxAttempts: z.string().trim().regex(/^\d*$/, "Attempts must be a number, or empty for unlimited."),
});

export async function saveQuizAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("content.manage");
  const parsed = quizSchema.safeParse({ id: formData.get("id"), title: formData.get("title"), description: formData.get("description") ?? "", passPercent: formData.get("passPercent"), maxAttempts: formData.get("maxAttempts") ?? "" });
  if (!parsed.success) return fail(parsed.error);
  const { id, maxAttempts, ...data } = parsed.data;
  const attempts = maxAttempts === "" ? null : Number(maxAttempts);
  if (attempts !== null && (attempts < 1 || attempts > 20)) return { ok: false, message: "Allow between 1 and 20 attempts, or leave it empty for unlimited." };
  const quiz = await db.quiz.findUnique({ where: { id } });
  if (!quiz) return { ok: false, message: "That quiz no longer exists." };
  await db.quiz.update({ where: { id }, data: { ...data, maxAttempts: attempts, isPublished: flag(formData, "isPublished"), isRequired: flag(formData, "isRequired") } });
  await audit({ actorId: actor.id, action: "quiz.updated", targetType: "Quiz", targetId: id, details: { title: data.title, passPercent: data.passPercent, maxAttempts: attempts } });
  revalidateCourse([`/learn/quizzes/${quiz.slug}`, `/admin/content/quizzes/${id}`]);
  return { ok: true, message: "Quiz settings saved." };
}

const OPTION_ROWS = 5;

/**
 * Saves one question. Options keep their ids when edited, so past attempts still
 * show what the student chose; empty rows are removed.
 */
export async function saveQuestionAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("content.manage");
  const quizId = z.string().min(1).max(40).parse(formData.get("quizId"));
  const questionId = String(formData.get("questionId") ?? "") || null;
  const prompt = String(formData.get("prompt") ?? "").trim();
  const explanation = String(formData.get("explanation") ?? "").trim().slice(0, 1000);
  if (prompt.length < 5 || prompt.length > 600) return { ok: false, message: "Write the question (5 to 600 characters)." };
  const correctRow = Number(formData.get("correct"));
  const rows = Array.from({ length: OPTION_ROWS }, (_, row) => ({ row, id: String(formData.get(`optionId_${row}`) ?? "") || null, text: String(formData.get(`option_${row}`) ?? "").trim().slice(0, 300) }));
  const filled = rows.filter((row) => row.text);
  if (filled.length < 2) return { ok: false, message: "Give at least two answer options." };
  if (!filled.some((row) => row.row === correctRow)) return { ok: false, message: "Mark which filled-in option is correct." };

  const quiz = await db.quiz.findUnique({ where: { id: quizId }, include: { questions: { select: { id: true } } } });
  if (!quiz) return { ok: false, message: "That quiz no longer exists." };
  if (questionId && !quiz.questions.some((question) => question.id === questionId)) return { ok: false, message: "That question no longer exists." };

  await db.$transaction(async (tx) => {
    const question = questionId
      ? await tx.quizQuestion.update({ where: { id: questionId }, data: { prompt, explanation } })
      : await tx.quizQuestion.create({ data: { quizId, prompt, explanation, position: quiz.questions.length + 1 } });
    const existing = await tx.quizOption.findMany({ where: { questionId: question.id }, select: { id: true } });
    const keep = new Set<string>();
    let position = 1;
    for (const row of filled) {
      const data = { text: row.text, isCorrect: row.row === correctRow, position: position++ };
      if (row.id && existing.some((option) => option.id === row.id)) {
        await tx.quizOption.update({ where: { id: row.id }, data });
        keep.add(row.id);
      } else {
        keep.add((await tx.quizOption.create({ data: { ...data, questionId: question.id } })).id);
      }
    }
    await tx.quizOption.deleteMany({ where: { questionId: question.id, id: { notIn: [...keep] } } });
  });
  await audit({ actorId: actor.id, action: questionId ? "quiz.question_updated" : "quiz.question_added", targetType: "Quiz", targetId: quizId, details: { prompt: prompt.slice(0, 120) } });
  revalidateCourse([`/learn/quizzes/${quiz.slug}`, `/admin/content/quizzes/${quizId}`]);
  return { ok: true, message: questionId ? "Question saved." : "Question added." };
}

export async function deleteQuestionAction(formData: FormData) {
  const actor = await assertPermission("content.manage");
  const questionId = z.string().min(1).max(40).parse(formData.get("questionId"));
  const question = await db.quizQuestion.findUnique({ where: { id: questionId }, include: { quiz: { select: { id: true, slug: true } } } });
  if (!question) return;
  await db.$transaction(async (tx) => {
    await tx.quizQuestion.delete({ where: { id: questionId } });
    const rest = await tx.quizQuestion.findMany({ where: { quizId: question.quizId }, orderBy: { position: "asc" }, select: { id: true } });
    for (const [index, item] of rest.entries()) await tx.quizQuestion.update({ where: { id: item.id }, data: { position: index + 1 } });
  });
  await audit({ actorId: actor.id, action: "quiz.question_deleted", targetType: "Quiz", targetId: question.quiz.id, details: { prompt: question.prompt.slice(0, 120) } });
  revalidateCourse([`/learn/quizzes/${question.quiz.slug}`, `/admin/content/quizzes/${question.quiz.id}`]);
}

// ── Assignments ─────────────────────────────────────────────────────────────

const assignmentSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().trim().min(3).max(160),
  instructions: z.string().trim().min(20, "Write the brief (at least a sentence).").max(50_000),
  maxFiles: z.coerce.number().int().min(0).max(10),
});

export async function saveAssignmentAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("content.manage");
  const parsed = assignmentSchema.safeParse({ id: formData.get("id"), title: formData.get("title"), instructions: String(formData.get("instructions") ?? "").replace(/\r\n/g, "\n"), maxFiles: formData.get("maxFiles") });
  if (!parsed.success) return fail(parsed.error);
  const { id, ...data } = parsed.data;
  const assignment = await db.assignment.findUnique({ where: { id } });
  if (!assignment) return { ok: false, message: "That assignment no longer exists." };
  const allow = { allowText: flag(formData, "allowText"), allowLinks: flag(formData, "allowLinks"), allowFiles: flag(formData, "allowFiles") };
  if (!allow.allowText && !allow.allowLinks && !allow.allowFiles) return { ok: false, message: "Allow at least one way to submit." };
  // The final project always counts towards the certificate; only weekly assignments can be optional.
  const isRequired = assignment.kind === "FINAL_PROJECT" ? true : flag(formData, "isRequired");
  await db.assignment.update({ where: { id }, data: { ...data, ...allow, isRequired, isPublished: flag(formData, "isPublished") } });
  await audit({ actorId: actor.id, action: "assignment.updated", targetType: "Assignment", targetId: id, details: { title: data.title } });
  revalidateCourse([`/learn/assignments/${assignment.slug}`, `/admin/content/assignments/${id}`]);
  return { ok: true, message: "Assignment saved." };
}
