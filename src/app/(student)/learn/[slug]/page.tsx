import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, ListTree } from "lucide-react";
import { setLessonCompleteAction } from "@/app/actions/learning";
import { CourseOutline } from "@/components/learning/course-outline";
import { LessonContent } from "@/components/learning/lesson-content";
import { buttonClasses } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { db } from "@/lib/db";
import { getFlagshipCourse } from "@/lib/course";
import { requireUser } from "@/lib/guards";
import { flattenLessons, getActivityStatus, getCompletedLessonIds, getCourseOutline, hasCourseAccess } from "@/lib/learning";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const course = await getFlagshipCourse();
  const lesson = course ? await db.lesson.findUnique({ where: { courseId_slug: { courseId: course.id, slug } }, select: { title: true } }) : null;
  return { title: lesson?.title ?? "Lesson", robots: { index: false } };
}

export default async function LessonPage({ params }: Params) {
  const { slug } = await params;
  const user = await requireUser(`/learn/${slug}`);
  const course = await getFlagshipCourse();
  if (!course) notFound();
  const lesson = await db.lesson.findUnique({ where: { courseId_slug: { courseId: course.id, slug } }, include: { module: { select: { title: true, weekNumber: true, isPublished: true } } } });
  if (!lesson || !lesson.isPublished || !lesson.module.isPublished) notFound();
  if (!(await hasCourseAccess(user, course.id))) redirect("/checkout");

  // Opening a lesson saves the place so "Continue learning" can return here.
  await db.$transaction([
    db.lessonProgress.upsert({ where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } }, create: { userId: user.id, lessonId: lesson.id }, update: { lastViewedAt: new Date() } }),
    db.enrollment.updateMany({ where: { userId: user.id, courseId: course.id }, data: { lastLessonId: lesson.id } }),
  ]);

  const [outline, completed, status, resources] = await Promise.all([
    getCourseOutline(course.id),
    getCompletedLessonIds(user.id, course.id),
    getActivityStatus(user.id, course.id),
    db.resource.findMany({ where: { lessonId: lesson.id, isPublished: true }, orderBy: { position: "asc" } }),
  ]);
  const lessons = flattenLessons(outline);
  const index = lessons.findIndex((item) => item.id === lesson.id);
  const previous = index > 0 ? lessons[index - 1] : null;
  const next = index >= 0 ? lessons[index + 1] ?? null : null;
  const done = completed.has(lesson.id);
  const currentModule = outline.find((module) => module.lessons.some((item) => item.id === lesson.id));
  const endOfWeek = currentModule && currentModule.lessons.at(-1)?.id === lesson.id ? [...currentModule.quizzes.map((quiz) => ({ href: `/learn/quizzes/${quiz.slug}`, title: quiz.title })), ...currentModule.assignments.map((assignment) => ({ href: `/learn/assignments/${assignment.slug}`, title: assignment.title }))] : [];

  return <div className="mx-auto grid max-w-6xl gap-10 xl:grid-cols-[minmax(0,1fr)_300px]">
    <article className="min-w-0">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted">
        <Link href="/learn" className="hover:text-ink">Course</Link><span aria-hidden>/</span>
        <span>{lesson.module.weekNumber ? `Week ${lesson.module.weekNumber}: ` : ""}{lesson.module.title}</span>
      </nav>
      <header className="mb-8 grid gap-3 border-b border-line pb-6">
        <h1 className="display text-[2rem] sm:text-[2.6rem]">{lesson.title}</h1>
        {lesson.summary && <p className="text-lg text-muted">{lesson.summary}</p>}
        <p className="flex items-center gap-2 text-sm text-subtle"><Clock aria-hidden className="size-4" />About {lesson.estimatedMinutes} minutes{done && <span className="ml-2 inline-flex items-center gap-1 font-semibold text-success"><CheckCircle2 aria-hidden className="size-4" />Completed</span>}</p>
      </header>
      <details className="mb-8 rounded-xl border border-line bg-surface xl:hidden">
        <summary className="flex min-h-12 cursor-pointer items-center gap-2 px-4 font-semibold"><ListTree aria-hidden className="size-5" />Course contents</summary>
        <div className="border-t border-line p-4"><CourseOutline outline={outline} completed={completed} currentLessonId={lesson.id} status={status} compact /></div>
      </details>
      <LessonContent markdown={lesson.body} />
      {resources.length > 0 && <section className="mt-10 grid gap-3" aria-labelledby="resources">
        <h2 id="resources" className="font-display text-xl font-semibold">Resources</h2>
        <ul className="grid gap-2">{resources.map((resource) => <li key={resource.id}><a className="link" href={resource.fileId ? `/api/files/${resource.fileId}` : resource.url ?? "#"} {...(resource.url ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{resource.title}</a>{resource.description && <span className="text-sm text-muted"> · {resource.description}</span>}</li>)}</ul>
      </section>}
      <footer className="mt-12 grid gap-6 border-t border-line pt-8">
        <form action={setLessonCompleteAction} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="lessonId" value={lesson.id} />
          <input type="hidden" name="complete" value={done ? "false" : "true"} />
          {done ? <><p className="flex items-center gap-2 font-semibold text-success"><CheckCircle2 aria-hidden className="size-5" />You completed this lesson</p><SubmitButton variant="ghost" size="sm" pendingText="Saving…">Mark as not complete</SubmitButton></>
            : <SubmitButton size="lg" pendingText="Saving…">Mark lesson complete</SubmitButton>}
        </form>
        {endOfWeek.length > 0 && <section className="rounded-xl border border-[#ecd2b8] bg-accent-soft/60 p-5" aria-labelledby="finish-week">
          <h2 id="finish-week" className="font-semibold">Finish {currentModule?.weekNumber ? `week ${currentModule.weekNumber}` : "this week"}</h2>
          <ul className="mt-2 grid gap-1">{endOfWeek.map((item) => <li key={item.href}><Link className="link" href={item.href}>{item.title}</Link></li>)}</ul>
        </section>}
        <nav aria-label="Lesson navigation" className="flex flex-wrap justify-between gap-3">
          {previous ? <Link href={`/learn/${previous.slug}`} className={buttonClasses({ variant: "secondary" })}><ArrowLeft aria-hidden className="size-4" /><span className="max-w-[14rem] truncate">{previous.title}</span></Link> : <span />}
          {next ? <Link href={`/learn/${next.slug}`} className={buttonClasses({ variant: done ? "primary" : "secondary" })}><span className="max-w-[14rem] truncate">Next: {next.title}</span><ArrowRight aria-hidden className="size-4" /></Link> : <Link href="/learn" className={buttonClasses({ variant: "secondary" })}>Back to course</Link>}
        </nav>
      </footer>
    </article>
    <aside className="hidden xl:block"><div className="sticky top-8 max-h-[calc(100vh-4rem)] overflow-y-auto rounded-card border border-line bg-surface p-4"><CourseOutline outline={outline} completed={completed} currentLessonId={lesson.id} status={status} compact /></div></aside>
  </div>;
}
