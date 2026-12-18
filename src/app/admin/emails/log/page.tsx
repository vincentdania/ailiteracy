import type { Metadata } from "next";
import Link from "next/link";
import type { EmailStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { EMAIL_TEMPLATES } from "@/lib/email/templates";
import { requirePermission } from "@/lib/guards";
import { formatDateTimeWat } from "@/lib/time";

export const metadata: Metadata = { title: "Sent emails" };

const STATUSES: EmailStatus[] = ["SENT", "FAILED", "SKIPPED", "QUEUED"];
const TONE: Record<EmailStatus, "success" | "danger" | "neutral" | "warning"> = { SENT: "success", FAILED: "danger", SKIPPED: "neutral", QUEUED: "warning" };

export default async function EmailLogPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requirePermission("settings.manage", "/admin/emails/log");
  const params = await searchParams;
  const status = STATUSES.includes(params.status as EmailStatus) ? (params.status as EmailStatus) : undefined;
  const q = (params.q ?? "").trim().slice(0, 120);
  const messages = await db.emailMessage.findMany({ where: { ...(status ? { status } : {}), ...(q ? { to: { contains: q, mode: "insensitive" } } : {}) }, orderBy: { createdAt: "desc" }, take: 200 });
  const label = (key: string) => (key in EMAIL_TEMPLATES ? EMAIL_TEMPLATES[key as keyof typeof EMAIL_TEMPLATES].label : key);
  return <div className="grid gap-6">
    <Link href="/admin/emails" className="text-sm font-semibold text-muted hover:text-ink">← Emails</Link>
    <PageHeader title="Sent emails" description="The latest 200 emails. A failed email is retried automatically only where the app sends it again (for example the next reminder run)." />
    <form className="flex flex-wrap items-end gap-3" role="search">
      <label className="grid gap-1 text-sm font-semibold">Recipient<input name="q" defaultValue={q} placeholder="email address" className="h-10 w-72 rounded-lg border border-line-strong bg-surface px-3 font-normal" /></label>
      {status && <input type="hidden" name="status" value={status} />}
      <button className={buttonClasses({ variant: "secondary", size: "sm" })}>Search</button>
    </form>
    <nav aria-label="Status" className="flex flex-wrap gap-2">
      <Link href={q ? `/admin/emails/log?q=${encodeURIComponent(q)}` : "/admin/emails/log"} className={buttonClasses({ size: "sm", variant: !status ? "primary" : "secondary" })}>All</Link>
      {STATUSES.map((value) => <Link key={value} href={`/admin/emails/log?status=${value}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={buttonClasses({ size: "sm", variant: status === value ? "primary" : "secondary" })}>{value.toLowerCase()}</Link>)}
    </nav>
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="border-b border-line text-xs text-muted uppercase"><tr><th className="px-4 py-3">When</th><th className="px-4 py-3">To</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Status</th></tr></thead>
        <tbody className="divide-y divide-line">
          {messages.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-muted">Nothing here.</td></tr>}
          {messages.map((message) => <tr key={message.id}>
            <td className="px-4 py-3 whitespace-nowrap">{formatDateTimeWat(message.createdAt)}</td>
            <td className="px-4 py-3">{message.userId ? <Link className="link" href={`/admin/users/${message.userId}`}>{message.to}</Link> : message.to}</td>
            <td className="px-4 py-3"><span className="font-semibold">{label(message.templateKey)}</span><div className="text-xs text-muted">{message.subject}</div></td>
            <td className="px-4 py-3"><Badge tone={TONE[message.status]}>{message.status.toLowerCase()}</Badge>{message.error && <div className="mt-1 max-w-xs text-xs text-danger">{message.error}</div>}</td>
          </tr>)}
        </tbody>
      </table>
    </div>
  </div>;
}
