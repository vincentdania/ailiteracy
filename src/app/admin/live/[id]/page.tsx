import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { addLiveClassResourceAction, cancelLiveClassAction, removeLiveClassResourceAction, setRecordingAction } from "@/app/actions/admin/live-classes";
import { ActionForm } from "@/components/admin/action-form";
import { LiveClassForm } from "@/components/admin/live-class-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { TextField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { endsAt } from "@/lib/live-classes";
import { getSetting } from "@/lib/settings";
import { formatDateTimeWat } from "@/lib/time";

export const metadata: Metadata = { title: "Live class" };

export default async function AdminLiveClassPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const { saved } = await searchParams;
  await requirePermission("liveClasses.manage", `/admin/live/${id}`);
  const liveClass = await db.liveClass.findUnique({ where: { id: id.slice(0, 40) }, include: { resources: { orderBy: { position: "asc" } }, suggestions: { select: { id: true, title: true } } } });
  if (!liveClass) notFound();
  const [modules, defaults] = await Promise.all([
    db.module.findMany({ where: { courseId: liveClass.courseId }, orderBy: { position: "asc" }, select: { id: true, weekNumber: true, title: true } }),
    getSetting("liveClass.defaults"),
  ]);
  const started = liveClass.startsAt <= new Date();
  const ended = endsAt(liveClass) <= new Date();
  return <div className="grid max-w-3xl gap-6">
    <Link href="/admin/live" className="text-sm font-semibold text-muted hover:text-ink">← Live classes</Link>
    <PageHeader title={liveClass.title} description={<span className="flex flex-wrap items-center gap-2">{formatDateTimeWat(liveClass.startsAt)}<Badge tone={liveClass.status === "PUBLISHED" ? "success" : liveClass.status === "CANCELLED" ? "danger" : "neutral"}>{liveClass.status.toLowerCase()}</Badge>{liveClass.reminderSentAt && <Badge>Reminder sent</Badge>}{liveClass.recordingNotifiedAt && <Badge>Recording email sent</Badge>}</span>} />
    {saved && <Alert tone="success" live>Saved.</Alert>}

    {liveClass.status === "PUBLISHED" && <section className="card grid gap-3 p-5" aria-labelledby="recording">
      <h2 id="recording" className="font-semibold">Recording</h2>
      {started ? <ActionForm action={setRecordingAction} submitLabel={liveClass.recordingUrl ? "Update recording" : "Add recording"} pendingText="Saving…">
        <input type="hidden" name="id" value={liveClass.id} />
        <TextField label="Recording link" name="recordingUrl" type="url" maxLength={500} defaultValue={liveClass.recordingUrl ?? ""} placeholder="https://youtu.be/… (unlisted) or a shared Google Drive link" hint={`Upload the video to YouTube as Unlisted, or share it from Google Drive or Zoom cloud, then paste the link. Leave empty and save to remove it.${ended ? "" : " The class is still running."}`} />
      </ActionForm> : <p className="text-sm text-muted">You can add the recording once the class has started.</p>}
    </section>}

    {liveClass.status !== "CANCELLED" && <section className="card p-5 sm:p-6" aria-label="Details"><LiveClassForm liveClass={liveClass} modules={modules} defaults={defaults} /></section>}

    <section className="card grid gap-3 p-5" aria-labelledby="resources">
      <h2 id="resources" className="font-semibold">Links for students</h2>
      <p className="text-sm text-muted">Slides, notes or templates shown on the class page.</p>
      {liveClass.resources.length > 0 && <ul className="grid gap-2">{liveClass.resources.map((resource) => <li key={resource.id} className="flex items-center justify-between gap-3 border-b border-line pb-2 text-sm">
        <a className="link break-all" href={resource.url ?? "#"} target="_blank" rel="noopener noreferrer">{resource.title}</a>
        <form action={removeLiveClassResourceAction}><input type="hidden" name="resourceId" value={resource.id} /><button type="submit" className="inline-flex items-center gap-1 text-danger hover:underline" aria-label={`Remove ${resource.title}`}><Trash2 aria-hidden className="size-4" />Remove</button></form>
      </li>)}</ul>}
      <ActionForm action={addLiveClassResourceAction} submitLabel="Add link" pendingText="Adding…" variant="secondary">
        <input type="hidden" name="liveClassId" value={liveClass.id} />
        <div className="grid gap-3 sm:grid-cols-2"><TextField label="Title" name="title" required maxLength={140} /><TextField label="Link" name="url" type="url" required maxLength={500} placeholder="https://" /></div>
      </ActionForm>
    </section>

    {liveClass.suggestions.length > 0 && <section className="card grid gap-2 p-5"><h2 className="font-semibold">Suggestions covered</h2><ul className="list-disc pl-5 text-sm">{liveClass.suggestions.map((item) => <li key={item.id}><Link className="link" href={`/admin/suggestions/${item.id}`}>{item.title}</Link></li>)}</ul></section>}

    {liveClass.status !== "CANCELLED" && !ended && <section className="card grid gap-3 border-[#f0c9c4] p-5" aria-labelledby="cancel">
      <h2 id="cancel" className="font-semibold">{liveClass.status === "DRAFT" ? "Delete draft" : "Cancel class"}</h2>
      <ActionForm action={cancelLiveClassAction} submitLabel={liveClass.status === "DRAFT" ? "Delete draft" : "Cancel this class"} pendingText="Working…" variant="danger">
        <input type="hidden" name="id" value={liveClass.id} />
        <p className="text-sm text-muted">{liveClass.status === "DRAFT" ? "Students never saw this draft." : "Students will see the class marked as cancelled. No email is sent, so post in the Telegram group too."}</p>
      </ActionForm>
    </section>}
  </div>;
}
