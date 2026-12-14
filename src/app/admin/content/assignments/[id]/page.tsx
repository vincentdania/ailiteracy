import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { saveAssignmentAction } from "@/app/actions/admin/content";
import { ActionForm } from "@/components/admin/action-form";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { CheckboxField, TextField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";

export const metadata: Metadata = { title: "Edit assignment" };

export default async function EditAssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePermission("content.manage", `/admin/content/assignments/${id}`);
  const assignment = await db.assignment.findUnique({ where: { id: id.slice(0, 40) }, include: { _count: { select: { submissions: true } } } });
  if (!assignment) notFound();
  const isFinal = assignment.kind === "FINAL_PROJECT";
  return <div className="grid max-w-4xl gap-6">
    <Link href="/admin/content" className="text-sm font-semibold text-muted hover:text-ink">← Course content</Link>
    <PageHeader title={assignment.title} description={`${isFinal ? "Final project, reviewed by staff" : "Weekly assignment"} · ${assignment._count.submissions} submissions`} actions={<Link href={`/admin/submissions?assignment=${assignment.id}`} className="link text-sm">See submissions</Link>} />
    <section className="card p-5 sm:p-6">
      <ActionForm action={saveAssignmentAction} submitLabel="Save assignment" pendingText="Saving…">
        <input type="hidden" name="id" value={assignment.id} />
        <TextField label="Title" name="title" required maxLength={160} defaultValue={assignment.title} />
        <MarkdownEditor name="instructions" label="Brief (Markdown)" defaultValue={assignment.instructions} rows={20} maxLength={50_000} />
        <fieldset className="grid gap-2"><legend className="mb-1 text-sm font-semibold">Students can submit</legend>
          <div className="flex flex-wrap gap-6"><CheckboxField label="A write-up" name="allowText" defaultChecked={assignment.allowText} /><CheckboxField label="Links" name="allowLinks" defaultChecked={assignment.allowLinks} /><CheckboxField label="Files" name="allowFiles" defaultChecked={assignment.allowFiles} /></div>
        </fieldset>
        <TextField label="Maximum files" name="maxFiles" type="number" min={0} max={10} required defaultValue={assignment.maxFiles} className="max-w-40" />
        <div className="flex flex-wrap gap-6">
          <CheckboxField label="Visible to students" name="isPublished" defaultChecked={assignment.isPublished} />
          {isFinal ? <p className="text-sm text-muted">The final project is always required for the certificate.</p> : <CheckboxField label="Required for the certificate" name="isRequired" defaultChecked={assignment.isRequired} />}
        </div>
      </ActionForm>
    </section>
  </div>;
}
