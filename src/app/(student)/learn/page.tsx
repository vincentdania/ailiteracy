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
import { getActivityStatus, getCompletedLessonIds, getCourseOutline, hasCourseAccess, progressSummary, resumeLesson } from "@/lib/learning";
import { Award, Download, FileText } from "lucide-react";

export const metadata: Metadata = { title: "Course", robots: { index: false } };

export default async function CoursePage() {
  const user = await requireUser("/learn");
  const course = await getFlagshipCourse();
  if (!course) redirect("/dashboard");
  if (!(await hasCourseAccess(user, course.id))) redirect("/checkout");
  const [outline, completed, status, enrollment] = await Promise.all([
    getCourseOutline(course.id),
    getCompletedLessonIds(user.id, course.id),
    getActivityStatus(user.id, course.id),
    db.enrollment.findUnique({ where: { userId_courseId: { userId: user.id, courseId: course.id } }, select: { lastLessonId: true } }),
  ]);
  const progress = progressSummary(outline, completed);
  const next = resumeLesson(outline, completed, enrollment?.lastLessonId ?? null);
  return <div className="mx-auto grid max-w-4xl gap-8">
    <PageHeader eyebrow="Course" title={course.title} description="All lessons are open. The four weeks are a recommended pace, not a timetable." actions={next && <Link href={`/learn/${next.slug}`} className={buttonClasses()}>{progress.done ? "Continue learning" : "Start the course"}</Link>} />
    <ProgressBar value={progress.percent} label={`${progress.done} of ${progress.total} lessons complete`} showValue />
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <a href="/api/starter-kit" className="card flex items-start gap-4 p-5 hover:border-ink" download>
        <Download aria-hidden className="mt-1 size-6 shrink-0 text-accent" />
        <span className="grid gap-1"><span className="font-semibold">Personal AI Agent Starter Kit</span><span className="text-sm text-muted">Tested SKILL.md templates, starter skills and deployment guides (ZIP)</span></span>
      </a>
      <a href="/api/downloads/claude-cheat-sheet" className="card flex items-start gap-4 p-5 hover:border-ink" download>
        <FileText aria-hidden className="mt-1 size-6 shrink-0 text-accent" />
        <span className="grid gap-1"><span className="font-semibold">Claude prompts cheat sheet</span><span className="text-sm text-muted">Prompts for getting Claude&apos;s help to install, configure and update Hermes (PDF)</span></span>
      </a>
      <Link href="/certificate" className="card flex items-start gap-4 p-5 hover:border-ink">
        <Award aria-hidden className="mt-1 size-6 shrink-0 text-accent" />
        <span className="grid gap-1"><span className="font-semibold">Your certificate</span><span className="text-sm text-muted">See what is left to earn it, or download it</span></span>
      </Link>
    </div>
    <CourseOutline outline={outline} completed={completed} status={status} />
  </div>;
}
