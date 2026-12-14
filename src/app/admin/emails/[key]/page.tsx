import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resetEmailTemplateAction, saveEmailTemplateAction, sendTestEmailAction } from "@/app/actions/admin/emails";
import { ActionForm } from "@/components/admin/action-form";
import { CheckboxField, TextAreaField, TextField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { fillPlaceholders, renderEmail } from "@/lib/email/render";
import { sampleVariables } from "@/lib/email/samples";
import { resolveTemplate } from "@/lib/email/send";
import { EMAIL_TEMPLATES, type EmailTemplateKey } from "@/lib/email/templates";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";

export const metadata: Metadata = { title: "Edit email" };

export default async function EmailTemplatePage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  await requirePermission("settings.manage", `/admin/emails/${key}`);
  if (!(key in EMAIL_TEMPLATES)) notFound();
  const templateKey = key as EmailTemplateKey;
  const definition = EMAIL_TEMPLATES[templateKey];
  const [resolved, override] = await Promise.all([resolveTemplate(templateKey), db.emailTemplate.findUnique({ where: { key } })]);
  const required = "required" in definition && definition.required === true;
  const variables = sampleVariables(definition.variables);
  const preview = renderEmail(fillPlaceholders(resolved.body, variables));
  return <div className="grid max-w-5xl gap-6">
    <Link href="/admin/emails" className="text-sm font-semibold text-muted hover:text-ink">← Emails</Link>
    <PageHeader title={definition.label} description={definition.description} />
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card grid content-start gap-4 p-5" aria-label="Edit">
        <ActionForm action={saveEmailTemplateAction} submitLabel="Save" pendingText="Saving…">
          <input type="hidden" name="key" value={key} />
          <TextField label="Subject" name="subject" required maxLength={200} defaultValue={resolved.subject} />
          <TextAreaField label="Message" name="body" rows={12} required maxLength={10_000} defaultValue={resolved.body} hint="Blank lines separate paragraphs. **bold**, [link text](https://…). A paragraph that is only a link becomes a button." />
          <p className="text-xs text-muted">Placeholders you can use: {definition.variables.map((name) => <code key={name} className="mr-1 rounded bg-sand px-1">{`{{${name}}}`}</code>)}</p>
          {required ? <p className="text-sm text-muted">This is an account email and is always sent.</p> : <CheckboxField label="Send this email" name="isEnabled" defaultChecked={resolved.enabled} />}
        </ActionForm>
        <div className="flex flex-wrap gap-4 border-t border-line pt-4">
          <ActionForm action={sendTestEmailAction} submitLabel="Send me a test" pendingText="Sending…" variant="secondary"><input type="hidden" name="key" value={key} /></ActionForm>
          {override && <ActionForm action={resetEmailTemplateAction} submitLabel="Reset to default" pendingText="Resetting…" variant="ghost"><input type="hidden" name="key" value={key} /></ActionForm>}
        </div>
      </section>
      <section className="grid content-start gap-2" aria-labelledby="preview">
        <h2 id="preview" className="text-sm font-semibold text-muted">Preview of the saved version, with example values</h2>
        <p className="text-sm"><span className="text-muted">Subject:</span> <span className="font-semibold">{fillPlaceholders(resolved.subject, variables)}</span></p>
        <iframe title="Email preview" srcDoc={preview.html} sandbox="" className="h-[560px] w-full rounded-xl border border-line bg-white" />
      </section>
    </div>
  </div>;
}
