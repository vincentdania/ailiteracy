"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/guards";
import { hasCourseAccess } from "@/lib/learning";
import { enforceRateLimit } from "@/lib/redis";
import { isPublicType } from "@/lib/suggestions";

export type SuggestionFormState = { ok: boolean; message: string };

const createSchema = z.object({
  type: z.enum(["TOPIC", "DIFFICULTY", "DEMO_REQUEST", "QUESTION", "FEEDBACK"]),
  title: z.string().trim().min(8, "Write a short title (at least 8 characters).").max(140, "Keep the title under 140 characters."),
  details: z.string().trim().max(2000, "Keep the details under 2,000 characters."),
  moduleId: z.string().max(40).optional(),
});

async function enrolledUser() {
  const user = await assertUser();
  const course = await getFlagshipCourse();
  if (!course || !(await hasCourseAccess(user, course.id))) throw new Error("Enrol in the course to take part.");
  return { user, course };
}

export async function createSuggestionAction(_previous: SuggestionFormState, formData: FormData): Promise<SuggestionFormState> {
  const { user, course } = await enrolledUser();
  const limit = await enforceRateLimit(`suggestion:${user.id}`, 5, 60 * 60);
  if (!limit.allowed) return { ok: false, message: "You've posted several suggestions in the last hour. Please try again later." };
  const parsed = createSchema.safeParse({ type: formData.get("type"), title: formData.get("title"), details: formData.get("details") ?? "", moduleId: formData.get("moduleId") || undefined });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  const { type, title, details, moduleId } = parsed.data;
  const weekModule = moduleId ? await db.module.findFirst({ where: { id: moduleId, courseId: course.id }, select: { id: true } }) : null;
  const isPublic = isPublicType(type);
  await db.$transaction(async (tx) => {
    const suggestion = await tx.suggestion.create({ data: { courseId: course.id, userId: user.id, type, title, details, moduleId: weekModule?.id ?? null, isPublic, voteCount: isPublic ? 1 : 0 } });
    // Authors back their own suggestion, as on most voting boards.
    if (isPublic) await tx.suggestionVote.create({ data: { suggestionId: suggestion.id, userId: user.id } });
  });
  revalidatePath("/community");
  return { ok: true, message: isPublic ? "Thanks. Your suggestion is on the board, and classmates can upvote it." : "Thanks. Your feedback was sent privately to the Hyrax team." };
}

/** Adds or removes the student's upvote. Counts are kept in step inside one transaction. */
export async function toggleVoteAction(formData: FormData) {
  const { user, course } = await enrolledUser();
  const suggestionId = z.string().min(1).max(40).parse(formData.get("suggestionId"));
  const limit = await enforceRateLimit(`vote:${user.id}`, 60, 10 * 60);
  if (!limit.allowed) return;
  try { await db.$transaction(async (tx) => {
    const suggestion = await tx.suggestion.findFirst({ where: { id: suggestionId, courseId: course.id, isPublic: true, duplicateOfId: null }, select: { id: true } });
    if (!suggestion) return;
    const removed = await tx.suggestionVote.deleteMany({ where: { suggestionId, userId: user.id } });
    if (removed.count > 0) {
      await tx.suggestion.update({ where: { id: suggestionId }, data: { voteCount: { decrement: removed.count } } });
      return;
    }
    await tx.suggestionVote.create({ data: { suggestionId, userId: user.id } });
    await tx.suggestion.update({ where: { id: suggestionId }, data: { voteCount: { increment: 1 } } });
  }); } catch (error) {
    // A double click can race two inserts; the first one already counted the vote.
    if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")) throw error;
  }
  revalidatePath("/community");
}
