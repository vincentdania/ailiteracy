"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/guards";
import { maybeIssueCertificate } from "@/lib/certificates";
import { hasCourseAccess } from "@/lib/learning";

const schema = z.object({ lessonId: z.string().min(1).max(40), complete: z.enum(["true", "false"]) });

export async function setLessonCompleteAction(formData: FormData) {
  const user = await assertUser();
  const parsed = schema.parse({ lessonId: formData.get("lessonId"), complete: formData.get("complete") });
  const lesson = await db.lesson.findUnique({ where: { id: parsed.lessonId }, select: { id: true, courseId: true, slug: true, isPublished: true } });
  if (!lesson?.isPublished || !(await hasCourseAccess(user, lesson.courseId))) throw new Error("You don't have access to this lesson.");
  const completedAt = parsed.complete === "true" ? new Date() : null;
  await db.lessonProgress.upsert({
    where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
    create: { userId: user.id, lessonId: lesson.id, completedAt },
    update: { completedAt, lastViewedAt: new Date() },
  });
  if (completedAt) await maybeIssueCertificate(user.id, lesson.courseId);
  revalidatePath(`/learn/${lesson.slug}`);
  revalidatePath("/learn");
  revalidatePath("/dashboard");
}
