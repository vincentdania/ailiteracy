import { db } from "@/lib/db";

/** The platform runs one flagship course. Its slug is fixed so links stay stable. */
export const FLAGSHIP_COURSE_SLUG = "personal-ai-agents-masterclass";

export async function getFlagshipCourse() {
  return db.course.findUnique({ where: { slug: FLAGSHIP_COURSE_SLUG } });
}

export async function getActiveEnrollment(userId: string, courseId: string) {
  return db.enrollment.findFirst({ where: { userId, courseId, status: "ACTIVE" } });
}
