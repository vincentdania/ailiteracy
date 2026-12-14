import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma, Role } from "@prisma/client";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "People" };

const PAGE_SIZE = 25;
const ROLES: Role[] = ["STUDENT", "INSTRUCTOR", "ADMIN"];

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; status?: string; page?: string }> }) {
  await requirePermission("students.view", "/admin/users");
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 100);
  const role = ROLES.includes(params.role as Role) ? (params.role as Role) : undefined;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const where: Prisma.UserWhereInput = {
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : {}),
    ...(role ? { role } : {}),
    ...(params.status === "suspended" ? { suspendedAt: { not: null } } : {}),
    ...(params.status === "unverified" ? { emailVerified: null } : {}),
  };
  const [total, users] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: { id: true, name: true, email: true, role: true, emailVerified: true, suspendedAt: true, createdAt: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (target: number) => `/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), ...(role ? { role } : {}), ...(params.status ? { status: params.status } : {}), page: String(target) })}`;

  return <div className="grid gap-6">
    <PageHeader eyebrow="Admin" title="People" description={`${total.toLocaleString("en-NG")} ${total === 1 ? "account" : "accounts"}`} />
    <form className="card flex flex-wrap items-end gap-3 p-4" role="search">
      <label className="grid min-w-56 flex-1 gap-1 text-sm font-semibold">Search
        <span className="relative"><Search aria-hidden className="absolute top-3.5 left-3 size-4 text-subtle" /><input name="q" defaultValue={q} placeholder="Name or email" className="h-11 w-full rounded-xl border border-line-strong bg-surface pr-3 pl-9 font-normal" /></span>
      </label>
      <label className="grid gap-1 text-sm font-semibold">Role
        <select name="role" defaultValue={role ?? ""} className="h-11 rounded-xl border border-line-strong bg-surface px-3 font-normal"><option value="">All roles</option>{ROLES.map((item) => <option key={item} value={item}>{item.charAt(0) + item.slice(1).toLowerCase()}</option>)}</select>
      </label>
      <label className="grid gap-1 text-sm font-semibold">Status
        <select name="status" defaultValue={params.status ?? ""} className="h-11 rounded-xl border border-line-strong bg-surface px-3 font-normal"><option value="">Any</option><option value="unverified">Email not confirmed</option><option value="suspended">Suspended</option></select>
      </label>
      <button className={buttonClasses({ variant: "secondary" })}>Apply</button>
    </form>
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line bg-sand text-xs tracking-wide text-muted uppercase"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Joined</th></tr></thead>
        <tbody className="divide-y divide-line">
          {users.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-muted">No accounts match.</td></tr>}
          {users.map((user) => <tr key={user.id} className="hover:bg-sand/60">
            <td className="px-4 py-3"><Link href={`/admin/users/${user.id}`} className="font-semibold text-ink hover:underline">{user.name}</Link><div className="text-xs text-muted">{user.email}</div></td>
            <td className="px-4 py-3"><Badge tone={user.role === "STUDENT" ? "neutral" : "accent"}>{user.role.toLowerCase()}</Badge></td>
            <td className="px-4 py-3">{user.suspendedAt ? <Badge tone="danger">Suspended</Badge> : user.emailVerified ? <Badge tone="success">Active</Badge> : <Badge tone="warning">Email not confirmed</Badge>}</td>
            <td className="px-4 py-3 text-muted">{formatDate(user.createdAt)}</td>
          </tr>)}
        </tbody>
      </table>
    </div>
    {pages > 1 && <nav aria-label="Pages" className="flex items-center justify-between text-sm">
      {page > 1 ? <Link className={buttonClasses({ variant: "secondary", size: "sm" })} href={pageHref(page - 1)}>Previous</Link> : <span />}
      <span className="text-muted">Page {page} of {pages}</span>
      {page < pages ? <Link className={buttonClasses({ variant: "secondary", size: "sm" })} href={pageHref(page + 1)}>Next</Link> : <span />}
    </nav>}
  </div>;
}
