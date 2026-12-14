import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { EMAIL_TEMPLATES, type EmailTemplateKey } from "@/lib/email/templates";
import { requirePermission } from "@/lib/guards";

export const metadata: Metadata = { title: "Emails" };

export default async function EmailTemplatesPage() {
  await requirePermission("settings.manage", "/admin/emails");
  const since = new Date(Date.now() - 7 * 86_400_000);
  const [overrides, failed] = await Promise.all([db.emailTemplate.findMany(), db.emailMessage.count({ where: { status: "FAILED", createdAt: { gte: since } } })]);
  const byKey = new Map(overrides.map((row) => [row.key, row]));
  return <div className="grid max-w-4xl gap-6">
    <PageHeader title="Emails" description="The automatic emails students receive. Edit the wording, switch optional ones off, and send yourself a test." actions={<Link href="/admin/emails/log" className="link text-sm">Sent emails{failed ? ` (${failed} failed this week)` : ""}</Link>} />
    <ul className="grid gap-2">{(Object.keys(EMAIL_TEMPLATES) as EmailTemplateKey[]).map((key) => {
      const definition = EMAIL_TEMPLATES[key];
      const override = byKey.get(key);
      const required = "required" in definition && definition.required === true;
      return <li key={key}><Link href={`/admin/emails/${key}`} className="card flex flex-wrap items-center justify-between gap-3 p-4 hover:border-ink">
        <span className="grid gap-0.5"><span className="font-semibold">{definition.label}</span><span className="text-sm text-muted">{definition.description}</span></span>
        <span className="flex gap-2">{required && <Badge>Always on</Badge>}{override && <Badge tone="accent">Edited</Badge>}{override && !override.isEnabled && <Badge tone="warning">Off</Badge>}</span>
      </Link></li>;
    })}</ul>
  </div>;
}
