import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateSuggestionAction } from "@/app/actions/admin/suggestions";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { SelectField, TextAreaField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { STATUS_LABEL, TYPE_LABEL } from "@/lib/suggestions";
import { formatDateTimeWat } from "@/lib/time";

export const metadata: Metadata = { title: "Suggestion" };

export default async function AdminSuggestionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePermission("suggestions.manage", `/admin/suggestions/${id}`);
  const suggestion = await db.suggestion.findUnique({ where: { id: id.slice(0, 40) }, include: { user: { select: { id: true, name: true, email: true } }, module: { select: { weekNumber: true, title: true } }, duplicates: { select: { id: true, title: true, voteCount: true } } } });
  if (!suggestion) notFound();
  const [classes, others] = await Promise.all([
    db.liveClass.findMany({ where: { courseId: suggestion.courseId, status: { in: ["PUBLISHED", "DRAFT"] } }, orderBy: { startsAt: "desc" }, take: 50, select: { id: true, title: true, startsAt: true } }),
    suggestion.type === "FEEDBACK" ? [] : db.suggestion.findMany({ where: { courseId: suggestion.courseId, id: { not: suggestion.id }, duplicateOfId: null, isPublic: true }, orderBy: { voteCount: "desc" }, take: 100, select: { id: true, title: true } }),
  ]);
  const isFeedback = suggestion.type === "FEEDBACK";
  return <div className="grid max-w-3xl gap-6">
    <Link href="/admin/suggestions" className="text-sm font-semibold text-muted hover:text-ink">← Suggestions</Link>
    <PageHeader title={suggestion.title} description={<span className="flex flex-wrap items-center gap-2"><Badge tone={STATUS_LABEL[suggestion.status].tone}>{STATUS_LABEL[suggestion.status].label}</Badge>{TYPE_LABEL[suggestion.type]} · {suggestion.voteCount} votes · {formatDateTimeWat(suggestion.createdAt)}</span>} />
    <section className="card grid gap-2 p-5">
      <p className="text-sm text-muted">From <Link className="link" href={`/admin/users/${suggestion.user.id}`}>{suggestion.user.name}</Link>{suggestion.module ? ` · Week ${suggestion.module.weekNumber}: ${suggestion.module.title}` : ""}{isFeedback ? " · private feedback" : ""}</p>
      {suggestion.details ? <p className="whitespace-pre-line">{suggestion.details}</p> : <p className="text-muted">No details given.</p>}
      {suggestion.duplicates.length > 0 && <p className="text-sm text-muted">Duplicates merged here: {suggestion.duplicates.map((item) => `${item.title} (${item.voteCount})`).join("; ")}</p>}
    </section>
    <section className="card p-5 sm:p-6" aria-label="Respond">
      <ActionForm action={updateSuggestionAction} submitLabel="Save" pendingText="Saving…">
        <input type="hidden" name="id" value={suggestion.id} />
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField label="Status" name="status" defaultValue={suggestion.status}>{Object.entries(STATUS_LABEL).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}</SelectField>
          <SelectField label="Covered in live class" name="liveClassId" defaultValue={suggestion.liveClassId ?? ""}><option value="">None</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.title} ({formatDateTimeWat(item.startsAt)})</option>)}</SelectField>
        </div>
        <TextAreaField label={isFeedback ? "Reply to the student (only they see it)" : "Public reply (shown on the board)"} name="response" rows={4} maxLength={2000} defaultValue={suggestion.response ?? ""} />
        <TextAreaField label="Internal note (staff only)" name="internalNote" rows={2} maxLength={2000} defaultValue={suggestion.internalNote ?? ""} />
        {!isFeedback && <div className="grid gap-3 sm:grid-cols-2">
          <SelectField label="Duplicate of" name="duplicateOfId" defaultValue={suggestion.duplicateOfId ?? ""} hint="Duplicates are hidden from the board; votes stay on each item."><option value="">Not a duplicate</option>{others.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</SelectField>
          <SelectField label="Visibility" name="visibility" defaultValue={suggestion.isPublic ? "public" : "hidden"} hint="Hide anything off-topic or inappropriate."><option value="public">Visible to students</option><option value="hidden">Hidden</option></SelectField>
        </div>}
      </ActionForm>
    </section>
  </div>;
}
