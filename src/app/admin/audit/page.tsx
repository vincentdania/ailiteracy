import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { formatDateTimeWat } from "@/lib/time";

export const metadata: Metadata = { title: "Audit log" };
const PAGE_SIZE = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requirePermission("audit.view", "/admin/audit");
  const page = Math.max(1, Number.parseInt((await searchParams).page ?? "1", 10) || 1);
  const [total, entries] = await Promise.all([
    db.auditLog.count(),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { actor: { select: { name: true, email: true } } } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return <div className="grid gap-6">
    <PageHeader eyebrow="Admin" title="Audit log" description="Sensitive actions, newest first. Entries cannot be edited." />
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-line bg-sand text-xs tracking-wide text-muted uppercase"><tr><th className="px-4 py-3">When (WAT)</th><th className="px-4 py-3">Who</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Details</th></tr></thead>
        <tbody className="divide-y divide-line">
          {entries.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-muted">Nothing recorded yet.</td></tr>}
          {entries.map((entry) => <tr key={entry.id} className="align-top">
            <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDateTimeWat(entry.createdAt)}</td>
            <td className="px-4 py-3">{entry.actor ? <><div className="font-semibold">{entry.actor.name}</div><div className="text-xs text-muted">{entry.actor.email}</div></> : <span className="text-muted">System</span>}</td>
            <td className="px-4 py-3"><code className="font-mono text-xs">{entry.action}</code>{entry.targetType === "User" && entry.targetId && <div><Link className="link text-xs" href={`/admin/users/${entry.targetId}`}>View person</Link></div>}</td>
            <td className="max-w-sm px-4 py-3 font-mono text-xs break-words text-muted">{entry.details ? JSON.stringify(entry.details) : ""}</td>
          </tr>)}
        </tbody>
      </table>
    </div>
    {pages > 1 && <nav aria-label="Pages" className="flex items-center justify-between text-sm">
      {page > 1 ? <Link className={buttonClasses({ variant: "secondary", size: "sm" })} href={`/admin/audit?page=${page - 1}`}>Newer</Link> : <span />}
      <span className="text-muted">Page {page} of {pages}</span>
      {page < pages ? <Link className={buttonClasses({ variant: "secondary", size: "sm" })} href={`/admin/audit?page=${page + 1}`}>Older</Link> : <span />}
    </nav>}
  </div>;
}
