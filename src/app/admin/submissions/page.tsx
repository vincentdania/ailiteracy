import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma, SubmissionStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { formatDateTimeWat } from "@/lib/time";

export const metadata: Metadata = { title: "Submissions" };

const PAGE_SIZE = 30;
const STATUSES: SubmissionStatus[] = ["SUBMITTED", "CHANGES_REQUESTED", "APPROVED"];
const LABEL: Record<SubmissionStatus, string> = { SUBMITTED: "Waiting", CHANGES_REQUESTED: "Changes requested", APPROVED: "Approved" };
const TONE = { SUBMITTED: "accent", CHANGES_REQUESTED: "warning", APPROVED: "success" } as const;

export default async function SubmissionsPage({ searchParams }: { searchParams: Promise<{ status?: string; kind?: string; page?: string; assignment?: string }> }) {
  await requirePermission("submissions.review", "/admin/submissions");
  const params = await searchParams;
  const status = params.status === "all" ? undefined : STATUSES.includes(params.status as SubmissionStatus) ? (params.status as SubmissionStatus) : "SUBMITTED";
  const kind = params.kind === "FINAL_PROJECT" || params.kind === "PRACTICAL" ? params.kind : undefined;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const assignmentId = params.assignment?.slice(0, 40);
  const where: Prisma.SubmissionWhereInput = { ...(status ? { status } : {}), ...(kind ? { assignment: { kind } } : {}), ...(assignmentId ? { assignmentId } : {}) };
  const [total, submissions, waitingFinal] = await Promise.all([
    db.submission.count({ where }),
    db.submission.findMany({
      where, orderBy: { createdAt: status === "SUBMITTED" ? "asc" : "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      include: { user: { select: { name: true, email: true } }, assignment: { select: { title: true, kind: true } }, _count: { select: { files: true } } },
    }),
    db.submission.count({ where: { status: "SUBMITTED", assignment: { kind: "FINAL_PROJECT" } } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (changes: Record<string, string | undefined>) => `/admin/submissions?${new URLSearchParams(Object.entries({ status: params.status, kind, assignment: assignmentId, ...changes }).filter((entry): entry is [string, string] => Boolean(entry[1])))}`;

  return <div className="grid gap-6">
    <PageHeader eyebrow="Admin" title="Submissions" description={`${waitingFinal} final ${waitingFinal === 1 ? "project is" : "projects are"} waiting for review. Oldest first.`} />
    <nav aria-label="Filter submissions" className="flex flex-wrap gap-2">
      {[["SUBMITTED", "Waiting"], ["CHANGES_REQUESTED", "Changes requested"], ["APPROVED", "Approved"], ["all", "All"]].map(([value, label]) => <Link key={value} href={href({ status: value, page: undefined })} aria-current={(params.status ?? "SUBMITTED") === value ? "page" : undefined} className={buttonClasses({ size: "sm", variant: (params.status ?? "SUBMITTED") === value ? "primary" : "secondary" })}>{label}</Link>)}
      <span className="mx-2 w-px bg-line" aria-hidden />
      {[[undefined, "All types"], ["FINAL_PROJECT", "Final projects"], ["PRACTICAL", "Weekly assignments"]].map(([value, label]) => <Link key={label} href={href({ kind: value, page: undefined })} aria-current={kind === value ? "page" : undefined} className={buttonClasses({ size: "sm", variant: kind === value ? "primary" : "ghost" })}>{label}</Link>)}
    </nav>
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-line bg-sand text-xs tracking-wide text-muted uppercase"><tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Assignment</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Submitted</th></tr></thead>
        <tbody className="divide-y divide-line">
          {submissions.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-muted">Nothing here.</td></tr>}
          {submissions.map((submission) => <tr key={submission.id} className="hover:bg-sand/60">
            <td className="px-4 py-3"><Link href={`/admin/submissions/${submission.id}`} className="font-semibold text-ink hover:underline">{submission.user.name}</Link><div className="text-xs text-muted">{submission.user.email}</div></td>
            <td className="px-4 py-3">{submission.assignment.kind === "FINAL_PROJECT" && <Badge tone="ink" className="mr-2">Final</Badge>}{submission.assignment.title}<div className="text-xs text-muted">{submission._count.files} file{submission._count.files === 1 ? "" : "s"}{submission.links.length ? ` · ${submission.links.length} link${submission.links.length === 1 ? "" : "s"}` : ""}</div></td>
            <td className="px-4 py-3"><Badge tone={TONE[submission.status]}>{LABEL[submission.status]}</Badge></td>
            <td className="px-4 py-3 text-muted">{formatDateTimeWat(submission.createdAt)}</td>
          </tr>)}
        </tbody>
      </table>
    </div>
    {pages > 1 && <nav aria-label="Pages" className="flex items-center justify-between text-sm"><span className="text-muted">Page {page} of {pages}</span><div className="flex gap-2">{page > 1 && <Link className={buttonClasses({ size: "sm", variant: "secondary" })} href={href({ page: String(page - 1) })}>Previous</Link>}{page < pages && <Link className={buttonClasses({ size: "sm", variant: "secondary" })} href={href({ page: String(page + 1) })}>Next</Link>}</div></nav>}
  </div>;
}
