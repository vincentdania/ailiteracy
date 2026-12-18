import type { Metadata } from "next";
import Link from "next/link";
import { BookPlus, ClipboardList, FileQuestion, Trophy } from "lucide-react";
import { saveCourseAction, saveModuleAction } from "@/app/actions/admin/content";
import { ActionForm } from "@/components/admin/action-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { CheckboxField, TextAreaField, TextField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";

export const metadata: Metadata = { title: "Course content" };

export default async function AdminContentPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requirePermission("content.manage", "/admin/content");
  const { deleted } = await searchParams;
  const course = await getFlagshipCourse();
  if (!course) return <Alert tone="warning" title="The course has not been set up">Run the database seed first.</Alert>;
  const [modules, finalProject] = await Promise.all([
    db.module.findMany({
      where: { courseId: course.id },
      orderBy: { position: "asc" },
      include: {
        lessons: { orderBy: { position: "asc" }, select: { id: true, title: true, slug: true, isPublished: true, isRequired: true, estimatedMinutes: true } },
        quizzes: { select: { id: true, title: true, isPublished: true, _count: { select: { questions: true } } } },
        assignments: { where: { kind: "PRACTICAL" }, select: { id: true, title: true, isPublished: true } },
      },
    }),
    db.assignment.findFirst({ where: { courseId: course.id, kind: "FINAL_PROJECT" }, select: { id: true, title: true, isPublished: true } }),
  ]);
  return <div className="grid max-w-5xl gap-8">
    <PageHeader title="Course content" description="Edit weeks, lessons, quizzes and assignments. Changes appear to students straight away." actions={<Link href="/admin/content/lessons/new" className={buttonClasses()}><BookPlus aria-hidden className="size-4" />New lesson</Link>} />
    {deleted && <Alert tone="success" live>Lesson deleted.</Alert>}
    <Alert tone="info" title="Edits here are the live version">The lessons were first loaded from the repository&apos;s content folder. Running <span className="font-mono">pnpm content:sync</span> on the server copies the repository version over these edits, so only run it on purpose.</Alert>

    <details className="card p-5 sm:p-6">
      <summary className="cursor-pointer font-display text-lg font-semibold">Course details</summary>
      <ActionForm action={saveCourseAction} submitLabel="Save course details" pendingText="Saving…" className="mt-4">
        <TextField label="Title" name="title" required maxLength={120} defaultValue={course.title} />
        <TextField label="Tagline" name="tagline" required maxLength={200} defaultValue={course.tagline} />
        <TextAreaField label="Description" name="description" rows={5} required maxLength={4000} defaultValue={course.description} />
      </ActionForm>
    </details>

    {modules.map((weekModule) => <section key={weekModule.id} className="card grid gap-5 p-5 sm:p-6" aria-labelledby={`week-${weekModule.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`week-${weekModule.id}`} className="font-display text-xl font-semibold">Week {weekModule.weekNumber}: {weekModule.title}</h2>
        {!weekModule.isPublished && <Badge tone="warning">Hidden</Badge>}
      </div>
      <ol className="grid gap-1">
        {weekModule.lessons.map((lesson, index) => <li key={lesson.id}><Link href={`/admin/content/lessons/${lesson.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 hover:bg-sand">
          <span><span className="text-sm text-muted">{index + 1}.</span> <span className="font-semibold">{lesson.title}</span></span>
          <span className="flex items-center gap-2 text-xs text-muted">{lesson.estimatedMinutes} min{!lesson.isRequired && <Badge>Optional</Badge>}{!lesson.isPublished && <Badge tone="warning">Hidden</Badge>}</span>
        </Link></li>)}
        {weekModule.quizzes.map((quiz) => <li key={quiz.id}><Link href={`/admin/content/quizzes/${quiz.id}`} className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 hover:bg-sand"><span className="flex items-center gap-2 font-semibold"><FileQuestion aria-hidden className="size-4 text-accent" />{quiz.title}</span><span className="flex gap-2 text-xs text-muted">{quiz._count.questions} questions{!quiz.isPublished && <Badge tone="warning">Hidden</Badge>}</span></Link></li>)}
        {weekModule.assignments.map((assignment) => <li key={assignment.id}><Link href={`/admin/content/assignments/${assignment.id}`} className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 hover:bg-sand"><span className="flex items-center gap-2 font-semibold"><ClipboardList aria-hidden className="size-4 text-accent" />{assignment.title}</span>{!assignment.isPublished && <Badge tone="warning">Hidden</Badge>}</Link></li>)}
      </ol>
      <div className="flex flex-wrap gap-3"><Link href={`/admin/content/lessons/new?week=${weekModule.id}`} className="link text-sm">Add a lesson to this week</Link></div>
      <details>
        <summary className="cursor-pointer text-sm font-semibold text-muted">Edit week details</summary>
        <ActionForm action={saveModuleAction} submitLabel="Save week" pendingText="Saving…" variant="secondary" className="mt-3">
          <input type="hidden" name="id" value={weekModule.id} />
          <TextField label="Title" name="title" required maxLength={120} defaultValue={weekModule.title} />
          <TextAreaField label="Summary" name="summary" rows={2} maxLength={600} defaultValue={weekModule.summary} />
          <TextAreaField label="What students can do afterwards" name="outcome" rows={2} maxLength={400} defaultValue={weekModule.outcome} />
          <CheckboxField label="Visible to students" name="isPublished" defaultChecked={weekModule.isPublished} />
        </ActionForm>
      </details>
    </section>)}

    {finalProject && <Link href={`/admin/content/assignments/${finalProject.id}`} className="card flex items-center justify-between gap-3 p-5 hover:border-ink"><span className="flex items-center gap-3 font-semibold"><Trophy aria-hidden className="size-5 text-accent" />{finalProject.title}</span>{!finalProject.isPublished && <Badge tone="warning">Hidden</Badge>}</Link>}
  </div>;
}
