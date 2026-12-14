import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Trash2 } from "lucide-react";
import { addLessonResourceAction, deleteLessonAction, removeLessonResourceAction } from "@/app/actions/admin/content";
import { ActionForm } from "@/components/admin/action-form";
import { LessonForm } from "@/components/admin/lesson-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { TextField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { formatDateTimeWat } from "@/lib/time";
import { ACCEPT_ATTRIBUTE, ACCEPTED_LABEL } from "@/lib/uploads";

export const metadata: Metadata = { title: "Edit lesson" };

export default async function EditLessonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const { saved } = await searchParams;
  await requirePermission("content.manage", `/admin/content/lessons/${id}`);
  const lesson = await db.lesson.findUnique({ where: { id: id.slice(0, 40) }, include: { resources: { orderBy: { position: "asc" }, include: { file: { select: { originalName: true, sizeBytes: true } } } }, _count: { select: { progress: { where: { completedAt: { not: null } } } } } } });
  if (!lesson) notFound();
  const modules = await db.module.findMany({ where: { courseId: lesson.courseId }, orderBy: { position: "asc" }, select: { id: true, weekNumber: true, title: true } });
  return <div className="grid max-w-4xl gap-6">
    <Link href="/admin/content" className="text-sm font-semibold text-muted hover:text-ink">← Course content</Link>
    <PageHeader title={lesson.title} description={<span className="flex flex-wrap items-center gap-2">{lesson.isPublished ? <Badge tone="success">Visible</Badge> : <Badge tone="warning">Hidden</Badge>}{lesson._count.progress} students completed · updated {formatDateTimeWat(lesson.updatedAt)}</span>} actions={lesson.isPublished && <Link href={`/learn/${lesson.slug}`} target="_blank" className="link inline-flex items-center gap-1 text-sm">View as a student<ExternalLink aria-hidden className="size-4" /></Link>} />
    {saved && <Alert tone="success" live>Lesson created. It is hidden until you tick &quot;Visible to students&quot;.</Alert>}
    <section className="card p-5 sm:p-6"><LessonForm lesson={lesson} modules={modules} /></section>

    <section className="card grid gap-3 p-5 sm:p-6" aria-labelledby="resources">
      <h2 id="resources" className="font-display text-lg font-semibold">Resources</h2>
      <p className="text-sm text-muted">Downloads and links listed under the lesson. Files are only served to enrolled students.</p>
      {lesson.resources.length > 0 && <ul className="grid gap-2">{lesson.resources.map((resource) => <li key={resource.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-2 text-sm">
        <span>{resource.fileId ? <a className="link" href={`/api/files/${resource.fileId}`}>{resource.title}</a> : <a className="link break-all" href={resource.url ?? "#"} target="_blank" rel="noopener noreferrer">{resource.title}</a>}<span className="text-muted"> · {resource.file ? `${resource.file.originalName}, ${Math.max(1, Math.round(resource.file.sizeBytes / 1024))} KB` : "link"}</span></span>
        <form action={removeLessonResourceAction}><input type="hidden" name="resourceId" value={resource.id} /><button type="submit" className="inline-flex items-center gap-1 text-danger hover:underline" aria-label={`Remove ${resource.title}`}><Trash2 aria-hidden className="size-4" />Remove</button></form>
      </li>)}</ul>}
      <ActionForm action={addLessonResourceAction} submitLabel="Add resource" pendingText="Uploading…" variant="secondary">
        <input type="hidden" name="lessonId" value={lesson.id} />
        <div className="grid gap-3 sm:grid-cols-2"><TextField label="Title" name="title" required maxLength={140} /><TextField label="Short description (optional)" name="description" maxLength={400} /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Link" name="url" type="url" maxLength={500} placeholder="https://" />
          <div className="grid gap-1.5"><label htmlFor="resource-file" className="text-sm font-semibold">…or a file</label><input id="resource-file" name="file" type="file" accept={ACCEPT_ATTRIBUTE} className="rounded-xl border border-dashed border-line-strong bg-surface px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-sand file:px-3 file:py-1 file:font-semibold" /><p className="text-xs text-muted">{ACCEPTED_LABEL}, up to 10 MB.</p></div>
        </div>
      </ActionForm>
    </section>

    <section className="card grid gap-3 p-5" aria-labelledby="delete">
      <h2 id="delete" className="font-semibold">Delete lesson</h2>
      <ActionForm action={deleteLessonAction} submitLabel="Delete this lesson" pendingText="Deleting…" variant="danger">
        <input type="hidden" name="id" value={lesson.id} />
        <p className="text-sm text-muted">Only possible while no student has opened it. Otherwise hide it instead.</p>
      </ActionForm>
    </section>
  </div>;
}
