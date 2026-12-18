import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FileText, Link2 } from "lucide-react";
import { submitAssignmentAction } from "@/app/actions/assessments";
import { LessonContent } from "@/components/learning/lesson-content";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { SubmitButton } from "@/components/ui/submit-button";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { hasCourseAccess } from "@/lib/learning";
import { formatDateTimeWat } from "@/lib/time";
import { ACCEPT_ATTRIBUTE, ACCEPTED_LABEL } from "@/lib/uploads";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ error?: string; submitted?: string }> };

export const metadata: Metadata = { title: "Assignment", robots: { index: false } };

const STATUS = {
  SUBMITTED: { label: "Submitted", tone: "accent" },
  APPROVED: { label: "Approved", tone: "success" },
  CHANGES_REQUESTED: { label: "Changes requested", tone: "warning" },
} as const;

export default async function AssignmentPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  const user = await requireUser(`/learn/assignments/${slug}`);
  const course = await getFlagshipCourse();
  if (!course) notFound();
  const assignment = await db.assignment.findUnique({ where: { courseId_slug: { courseId: course.id, slug } }, include: { module: { select: { weekNumber: true } } } });
  if (!assignment?.isPublished) notFound();
  if (!(await hasCourseAccess(user, course.id))) redirect("/checkout");

  const submissions = await db.submission.findMany({
    where: { assignmentId: assignment.id, userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { files: { include: { file: { select: { id: true, originalName: true, sizeBytes: true } } } }, reviewedBy: { select: { name: true } } },
  });
  const latest = submissions[0];
  const isFinal = assignment.kind === "FINAL_PROJECT";
  const approved = latest?.status === "APPROVED";

  return <div className="mx-auto grid max-w-3xl gap-8">
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-muted"><Link href="/learn" className="hover:text-ink">Course</Link><span aria-hidden>/</span><span>{isFinal ? "Final project" : assignment.module?.weekNumber ? `Week ${assignment.module.weekNumber}` : "Assignment"}</span></nav>
    <PageHeader eyebrow={isFinal ? "Final project" : "Assignment"} title={assignment.title} description={latest ? <span className="inline-flex items-center gap-2">Status: <Badge tone={STATUS[latest.status].tone}>{isFinal && latest.status === "SUBMITTED" ? "Waiting for review" : STATUS[latest.status].label}</Badge></span> : undefined} />
    {query.submitted && <Alert tone="success" title="Submission received" live>{isFinal ? "Thank you. A reviewer will check your final project, and you will get an email when it has been reviewed." : "Thank you. This assignment now counts towards your certificate. A reviewer may add feedback."}</Alert>}
    {query.error && <Alert tone="danger" live>{query.error}</Alert>}

    <section aria-labelledby="brief" className="grid gap-3">
      <h2 id="brief" className="sr-only">Brief</h2>
      <LessonContent markdown={assignment.instructions} />
    </section>

    {latest?.feedback && <Alert tone={latest.status === "APPROVED" ? "success" : "warning"} title={`Feedback from ${latest.reviewedBy?.name ?? "the reviewer"}`}>
      <p className="whitespace-pre-line">{latest.feedback}</p>
    </Alert>}

    {approved ? <Alert tone="success" title="Approved">There is nothing more to submit for this {isFinal ? "project" : "assignment"}. <Link className="link" href={isFinal ? "/certificate" : "/learn"}>{isFinal ? "See your certificate" : "Back to the course"}</Link></Alert>
      : <form id="submit" action={submitAssignmentAction} className="card grid gap-5 p-5 sm:p-6" aria-labelledby="submit-heading">
        <input type="hidden" name="assignmentId" value={assignment.id} />
        <h2 id="submit-heading" className="font-display text-xl font-semibold">{latest ? "Submit an updated version" : "Submit your work"}</h2>
        {assignment.allowText && <div className="grid gap-1.5">
          <label htmlFor="text" className="font-semibold">Your write-up</label>
          <textarea id="text" name="text" rows={10} maxLength={20000} className="rounded-xl border border-line-strong bg-surface px-4 py-3 leading-relaxed" placeholder="Write or paste your answer here. Markdown is fine." />
        </div>}
        {assignment.allowLinks && <div className="grid gap-1.5">
          <label htmlFor="links" className="font-semibold">Links <span className="font-normal text-muted">(optional)</span></label>
          <textarea id="links" name="links" rows={2} className="rounded-xl border border-line-strong bg-surface px-4 py-3" placeholder="https://… (one per line, up to five)" aria-describedby="links-help" />
          <p id="links-help" className="text-sm text-muted">For example a shared screen recording. Make sure anyone with the link can view it.</p>
        </div>}
        {assignment.allowFiles && assignment.maxFiles > 0 && <div className="grid gap-1.5">
          <label htmlFor="files" className="font-semibold">Files <span className="font-normal text-muted">(optional)</span></label>
          <input id="files" name="files" type="file" multiple accept={ACCEPT_ATTRIBUTE} className="rounded-xl border border-dashed border-line-strong bg-surface px-4 py-3 file:mr-3 file:rounded-lg file:border-0 file:bg-sand file:px-3 file:py-1.5 file:font-semibold" aria-describedby="files-help" />
          <p id="files-help" className="text-sm text-muted">Up to {assignment.maxFiles} files, 10 MB each: {ACCEPTED_LABEL}.</p>
        </div>}
        <Alert tone="warning" title="Check before you submit">Remove API keys, bot tokens, passwords, phone numbers and customer details from everything you upload.</Alert>
        <div><SubmitButton size="lg" pendingText="Uploading…">{latest ? "Submit update" : "Submit"}</SubmitButton></div>
      </form>}

    {submissions.length > 0 && <section aria-labelledby="history" className="grid gap-3">
      <h2 id="history" className="font-display text-xl font-semibold">Your submissions</h2>
      <ol className="grid gap-3">
        {submissions.map((submission) => <li key={submission.id} className="card grid gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">{formatDateTimeWat(submission.createdAt)}</p><Badge tone={STATUS[submission.status].tone}>{STATUS[submission.status].label}</Badge></div>
          {submission.text && <details><summary className="cursor-pointer text-sm font-semibold text-muted">Write-up ({submission.text.length.toLocaleString("en-GB")} characters)</summary><p className="mt-2 text-sm whitespace-pre-line">{submission.text}</p></details>}
          {(submission.links.length > 0 || submission.files.length > 0) && <ul className="grid gap-1 text-sm">
            {submission.links.map((link) => <li key={link} className="flex items-center gap-2"><Link2 aria-hidden className="size-4 text-muted" /><a className="link break-all" href={link} target="_blank" rel="noopener noreferrer nofollow">{link}</a></li>)}
            {submission.files.map(({ file }) => <li key={file.id} className="flex items-center gap-2"><FileText aria-hidden className="size-4 text-muted" /><a className="link" href={`/api/files/${file.id}`}>{file.originalName}</a><span className="text-subtle">{Math.max(1, Math.round(file.sizeBytes / 1024))} KB</span></li>)}
          </ul>}
          {submission.feedback && submission.id !== latest?.id && <p className="border-t border-line pt-3 text-sm whitespace-pre-line"><span className="font-semibold">Feedback: </span>{submission.feedback}</p>}
        </li>)}
      </ol>
    </section>}
  </div>;
}
