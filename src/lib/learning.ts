import { cache } from "react";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import type { CurrentUser } from "@/lib/guards";

export type OutlineLesson = { id: string; slug: string; title: string; summary: string; estimatedMinutes: number; isRequired: boolean };
export type OutlineActivity = { id: string; slug: string; title: string };
export type OutlineModule = { id: string; title: string; summary: string; outcome: string; weekNumber: number | null; lessons: OutlineLesson[]; quizzes: OutlineActivity[]; assignments: (OutlineActivity & { kind: "PRACTICAL" | "FINAL_PROJECT" })[] };

/** Published weeks and lessons in teaching order. */
export const getCourseOutline = cache(async (courseId: string): Promise<OutlineModule[]> => {
  const modules = await db.module.findMany({
    where: { courseId, isPublished: true },
    orderBy: { position: "asc" },
    select: {
      id: true, title: true, summary: true, outcome: true, weekNumber: true,
      lessons: { where: { isPublished: true }, orderBy: { position: "asc" }, select: { id: true, slug: true, title: true, summary: true, estimatedMinutes: true, isRequired: true } },
      quizzes: { where: { isPublished: true }, orderBy: { position: "asc" }, select: { id: true, slug: true, title: true } },
      assignments: { where: { isPublished: true }, orderBy: { position: "asc" }, select: { id: true, slug: true, title: true, kind: true } },
    },
  });
  return modules;
});

export function flattenLessons(outline: OutlineModule[]) {
  return outline.flatMap((module) => module.lessons.map((lesson) => ({ ...lesson, module })));
}

export async function getCompletedLessonIds(userId: string, courseId: string) {
  const rows = await db.lessonProgress.findMany({ where: { userId, completedAt: { not: null }, lesson: { courseId } }, select: { lessonId: true } });
  return new Set(rows.map((row) => row.lessonId));
}

export function progressSummary(outline: OutlineModule[], completed: Set<string>) {
  const lessons = flattenLessons(outline);
  const required = lessons.filter((lesson) => lesson.isRequired);
  const done = required.filter((lesson) => completed.has(lesson.id)).length;
  return { total: required.length, done, percent: required.length ? Math.round((done / required.length) * 100) : 0 };
}

export function moduleProgress(module: OutlineModule, completed: Set<string>) {
  const total = module.lessons.length;
  const done = module.lessons.filter((lesson) => completed.has(lesson.id)).length;
  return { total, done, percent: total ? Math.round((done / total) * 100) : 0 };
}

/**
 * Where "Continue learning" goes: the last lesson opened if unfinished, otherwise
 * the next unfinished lesson after it, otherwise the first unfinished lesson.
 */
export function resumeLesson(outline: OutlineModule[], completed: Set<string>, lastLessonId: string | null) {
  const lessons = flattenLessons(outline);
  if (lessons.length === 0) return null;
  const lastIndex = lastLessonId ? lessons.findIndex((lesson) => lesson.id === lastLessonId) : -1;
  if (lastIndex >= 0 && !completed.has(lessons[lastIndex]!.id)) return lessons[lastIndex]!;
  const after = lessons.slice(lastIndex + 1).find((lesson) => !completed.has(lesson.id));
  return after ?? lessons.find((lesson) => !completed.has(lesson.id)) ?? null;
}

/** Which quizzes a student has passed and which assignments count as done, for outline ticks. */
export async function getActivityStatus(userId: string, courseId: string) {
  const [passed, submissions] = await Promise.all([
    db.quizAttempt.findMany({ where: { userId, passed: true, quiz: { courseId } }, select: { quizId: true }, distinct: ["quizId"] }),
    db.submission.findMany({ where: { userId, assignment: { courseId } }, orderBy: { createdAt: "desc" }, select: { assignmentId: true, status: true } }),
  ]);
  const latest = new Map<string, string>();
  for (const submission of submissions) if (!latest.has(submission.assignmentId)) latest.set(submission.assignmentId, submission.status);
  return { passedQuizIds: new Set(passed.map((row) => row.quizId)), submissionStatus: latest };
}

/** Students need an active enrolment. Staff can open every lesson to check content. */
export async function hasCourseAccess(user: CurrentUser, courseId: string) {
  if (can(user.role, "admin.access")) return true;
  const enrollment = await db.enrollment.findFirst({ where: { userId: user.id, courseId, status: "ACTIVE" }, select: { id: true } });
  return Boolean(enrollment);
}
