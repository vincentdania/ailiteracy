import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CourseOutline } from "@/components/learning/course-outline";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressBar } from "@/components/ui/progress-bar";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { getCompletedLessonIds, getCourseOutline, hasCourseAccess, progressSummary, resumeLesson } from "@/lib/learning";

export const metadata: Metadata = { title: "Course", robots: { index: false } };

export default async function CoursePage() {
  const user = await requireUser("/learn");
  const course = await getFlagshipCourse();
  if (!course) redirect("/dashboard");
  if (!(await hasCourseAccess(user, course.id))) redirect("/checkout");
  const [outline, completed, enrollment] = await Promise.all([
    getCourseOutline(course.id),
    getCompletedLessonIds(user.id, course.id),
    db.enrollment.findUnique({ where: { userId_courseId: { userId: user.id, courseId: course.id } }, select: { lastLessonId: true } }),
  ]);
  const progress = progressSummary(outline, completed);
  const next = resumeLesson(outline, completed, enrollment?.lastLessonId ?? null);
  return <div className="mx-auto grid max-w-4xl gap-8">
    <PageHeader eyebrow="Course" title={course.title} description="All lessons are open. The four weeks are a recommended pace, not a timetable." actions={next && <Link href={`/learn/${next.slug}`} className={buttonClasses()}>{progress.done ? "Continue learning" : "Start the course"}</Link>} />
    <ProgressBar value={progress.percent} label={`${progress.done} of ${progress.total} lessons complete`} showValue />
    <CourseOutline outline={outline} completed={completed} />
  </div>;
}
