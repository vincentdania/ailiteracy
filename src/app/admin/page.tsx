import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { formatDateTimeWat } from "@/lib/time";

export default async function AdminOverviewPage() {
  await requirePermission("admin.access");
  const [students, verified, staff, suspended, recentUsers] = await Promise.all([
    db.user.count({ where: { role: "STUDENT" } }),
    db.user.count({ where: { role: "STUDENT", emailVerified: { not: null } } }),
    db.user.count({ where: { role: { in: ["ADMIN", "INSTRUCTOR"] } } }),
    db.user.count({ where: { suspendedAt: { not: null } } }),
    db.user.findMany({ orderBy: { createdAt: "desc" }, take: 8, select: { id: true, name: true, email: true, createdAt: true } }),
  ]);
  return <div className="grid gap-8">
    <PageHeader eyebrow="Admin" title="Overview" />
    <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Registered students" value={students.toLocaleString("en-NG")} />
      <Stat label="Confirmed email" value={verified.toLocaleString("en-NG")} />
      <Stat label="Staff accounts" value={staff.toLocaleString("en-NG")} />
      <Stat label="Suspended accounts" value={suspended.toLocaleString("en-NG")} />
    </section>
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-4"><h2 className="font-semibold">Newest accounts</h2><Link className="link text-sm" href="/admin/users">All people</Link></div>
      <ul className="divide-y divide-line">
        {recentUsers.length === 0 && <li className="px-5 py-4 text-sm text-muted">No accounts yet.</li>}
        {recentUsers.map((user) => <li key={user.id}><Link href={`/admin/users/${user.id}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 hover:bg-sand"><span><span className="font-semibold">{user.name}</span> <span className="text-sm text-muted">{user.email}</span></span><span className="text-xs text-subtle">{formatDateTimeWat(user.createdAt)}</span></Link></li>)}
      </ul>
    </section>
  </div>;
}
