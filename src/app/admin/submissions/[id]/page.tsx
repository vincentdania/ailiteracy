import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, Link2 } from "lucide-react";
import { reviewSubmissionAction } from "@/app/actions/admin/submissions";
import { ActionForm } from "@/components/admin/action-form";
import { LessonContent } from "@/components/learning/lesson-content";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { isInlineMime } from "@/lib/uploads";
import { formatDateTimeWat } from "@/lib/time";

export const metadata: Metadata = { title: "Review submission" };

const LABEL = { SUBMITTED: "Waiting for review", CHANGES_REQUESTED: "Changes requested", APPROVED: "Approved" } as const;
const TONE = { SUBMITTED: "accent", CHANGES_REQUESTED: "warning", APPROVED: "success" } as const;

export default async function ReviewSubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePermission("submissions.review", `/admin/submissions/${id}`);
  const submission = await db.submission.findUnique({
    where: { id: id.slice(0, 40) },
    include: {
      user: { select: { id: true, name: true, email: true } },
      assignment: true,
      reviewedBy: { select: { name: true } },
      files: { include: { file: true } },
    },
  });
  if (!submission) notFound();
  const history = await db.submission.findMany({ where: { assignmentId: submission.assignmentId, userId: submission.userId }, orderBy: { createdAt: "desc" }, select: { id: true, status: true, createdAt: true } });
  const isLatest = history[0]?.id === submission.id;

  return <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
    <div className="grid min-w-0 gap-6">
      <PageHeader eyebrow={submission.assignment.kind === "FINAL_PROJECT" ? "Final project" : "Assignment"} title={submission.assignment.title} description={<span className="flex flex-wrap items-center gap-2"><Link className="link" href={`/admin/users/${submission.user.id}`}>{submission.user.name}</Link><span>· {formatDateTimeWat(submission.createdAt)}</span><Badge tone={TONE[submission.status]}>{LABEL[submission.status]}</Badge></span>} />
      <section className="card grid gap-3 p-5 sm:p-6" aria-labelledby="writeup">
        <h2 id="writeup" className="font-display text-lg font-semibold">Write-up</h2>
        {submission.text ? <LessonContent markdown={submission.text} /> : <p className="text-muted">No write-up.</p>}
      </section>
      {(submission.links.length > 0 || submission.files.length > 0) && <section className="card grid gap-3 p-5 sm:p-6" aria-labelledby="evidence">
        <h2 id="evidence" className="font-display text-lg font-semibold">Links and files</h2>
        <ul className="grid gap-2 text-sm">
          {submission.links.map((link) => <li key={link} className="flex items-center gap-2"><Link2 aria-hidden className="size-4 text-muted" /><a className="link break-all" href={link} target="_blank" rel="noopener noreferrer nofollow">{link}</a></li>)}
          {submission.files.map(({ file }) => <li key={file.id} className="flex flex-wrap items-center gap-2"><FileText aria-hidden className="size-4 text-muted" /><a className="link" href={`/api/files/${file.id}`}>{file.originalName}</a><span className="text-subtle">{Math.max(1, Math.round(file.sizeBytes / 1024))} KB</span>{isInlineMime(file.mimeType) && <a className="link text-xs" href={`/api/files/${file.id}?view=1`} target="_blank" rel="noopener noreferrer">View</a>}</li>)}
        </ul>
        <div className="grid gap-3 sm:grid-cols-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- private, access-checked images */}
          {submission.files.filter(({ file }) => isInlineMime(file.mimeType)).map(({ file }) => <a key={file.id} href={`/api/files/${file.id}?view=1`} target="_blank" rel="noopener noreferrer"><img src={`/api/files/${file.id}?view=1`} alt={file.originalName} className="max-h-80 w-full rounded-lg border border-line object-contain" loading="lazy" /></a>)}
        </div>
      </section>}
      <details className="card p-5"><summary className="cursor-pointer font-semibold">Assignment brief</summary><div className="mt-3"><LessonContent markdown={submission.assignment.instructions} /></div></details>
    </div>
    <aside className="grid gap-4 xl:sticky xl:top-8">
      <section className="card grid gap-4 p-5" aria-labelledby="review">
        <h2 id="review" className="font-display text-lg font-semibold">Review</h2>
        {submission.reviewedAt && <p className="text-sm text-muted">Last reviewed by {submission.reviewedBy?.name ?? "a reviewer"} on {formatDateTimeWat(submission.reviewedAt)}.</p>}
        {isLatest ? <ActionForm action={reviewSubmissionAction} submitLabel="Save review" pendingText="Saving…">
          <input type="hidden" name="submissionId" value={submission.id} />
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-semibold">Decision</legend>
            <label className="flex items-center gap-2"><input type="radio" name="decision" value="APPROVED" required defaultChecked={submission.status === "APPROVED"} className="size-4 accent-[#0b132b]" />Approve</label>
            <label className="flex items-center gap-2"><input type="radio" name="decision" value="CHANGES_REQUESTED" defaultChecked={submission.status === "CHANGES_REQUESTED"} className="size-4 accent-[#0b132b]" />Request changes</label>
          </fieldset>
          <label className="grid gap-1 text-sm font-semibold">Feedback to the student
            <textarea name="feedback" rows={7} maxLength={5000} defaultValue={submission.feedback ?? ""} className="rounded-xl border border-line-strong bg-surface px-3 py-2 font-normal" placeholder="What works well, and what to change. Required when requesting changes." />
          </label>
          <p className="text-xs text-muted">The student is emailed straight away. Approving the final project issues the certificate if everything else is complete.</p>
        </ActionForm> : <p className="text-sm">The student has submitted a newer version. <Link className="link" href={`/admin/submissions/${history[0]?.id}`}>Review the latest</Link></p>}
      </section>
      {history.length > 1 && <section className="card grid gap-2 p-5" aria-labelledby="versions">
        <h2 id="versions" className="font-semibold">All versions</h2>
        <ol className="grid gap-1 text-sm">{history.map((item) => <li key={item.id}><Link className={item.id === submission.id ? "font-semibold" : "link"} href={`/admin/submissions/${item.id}`}>{formatDateTimeWat(item.createdAt)}</Link> · {LABEL[item.status]}</li>)}</ol>
      </section>}
    </aside>
  </div>;
}
