import type { Metadata } from "next";
import Link from "next/link";
import type { OrderStatus, Prisma } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { formatNaira } from "@/lib/money";
import { ORDER_TONE } from "@/lib/payments/labels";
import { formatDateTimeWat } from "@/lib/time";

export const metadata: Metadata = { title: "Payments" };

const STATUSES: OrderStatus[] = ["SUCCESS", "PENDING", "FAILED", "ABANDONED"];
const PAGE_SIZE = 50;

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requirePermission("payments.view", "/admin/payments");
  const params = await searchParams;
  const status = STATUSES.includes(params.status as OrderStatus) ? (params.status as OrderStatus) : undefined;
  const q = (params.q ?? "").trim().slice(0, 120);
  const page = Math.max(1, Number(params.page) || 1);
  const where: Prisma.OrderWhereInput = { ...(status ? { status } : {}), ...(q ? { OR: [{ reference: { contains: q, mode: "insensitive" } }, { user: { email: { contains: q, mode: "insensitive" } } }, { user: { name: { contains: q, mode: "insensitive" } } }] } : {}) };
  const since30 = new Date(Date.now() - 30 * 86_400_000);
  const [orders, total, allTime, last30, pending] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { user: { select: { id: true, name: true, email: true } } } }),
    db.order.count({ where }),
    db.order.aggregate({ where: { status: "SUCCESS" }, _sum: { amountKobo: true }, _count: true }),
    db.order.aggregate({ where: { status: "SUCCESS", paidAt: { gte: since30 } }, _sum: { amountKobo: true }, _count: true }),
    db.order.count({ where: { status: "PENDING", createdAt: { gte: new Date(Date.now() - 2 * 86_400_000) } } }),
  ]);
  const href = (changes: Record<string, string | undefined>) => { const query = new URLSearchParams(Object.entries({ status, q: q || undefined, ...changes }).filter((entry): entry is [string, string] => Boolean(entry[1]))); return query.size ? `/admin/payments?${query}` : "/admin/payments"; };
  return <div className="grid gap-6">
    <PageHeader title="Payments" description="Paystack orders. Access is only granted after Paystack confirms a payment on the server." />
    <section aria-label="Totals" className="grid gap-4 sm:grid-cols-3">
      <Stat label="Paid, all time" value={formatNaira(allTime._sum.amountKobo ?? 0)} hint={`${allTime._count} payments`} />
      <Stat label="Paid, last 30 days" value={formatNaira(last30._sum.amountKobo ?? 0)} hint={`${last30._count} payments`} />
      <Stat label="Pending (last 48 hours)" value={pending.toLocaleString("en-NG")} hint="Usually bank transfers waiting to clear" />
    </section>
    <form className="flex flex-wrap items-end gap-3" role="search">
      <label className="grid gap-1 text-sm font-semibold">Search<input name="q" defaultValue={q} placeholder="Email, name or reference" className="h-10 w-72 rounded-lg border border-line-strong bg-surface px-3 font-normal" /></label>
      {status && <input type="hidden" name="status" value={status} />}
      <button className={buttonClasses({ variant: "secondary", size: "sm" })}>Search</button>
    </form>
    <nav aria-label="Status" className="flex flex-wrap gap-2">
      <Link href={href({ status: undefined, page: undefined })} aria-current={!status ? "page" : undefined} className={buttonClasses({ size: "sm", variant: !status ? "primary" : "secondary" })}>All</Link>
      {STATUSES.map((value) => <Link key={value} href={href({ status: value, page: undefined })} aria-current={status === value ? "page" : undefined} className={buttonClasses({ size: "sm", variant: status === value ? "primary" : "secondary" })}>{value.toLowerCase()}</Link>)}
    </nav>
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-line text-xs text-muted uppercase"><tr><th className="px-4 py-3">Started</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Reference</th></tr></thead>
        <tbody className="divide-y divide-line">
          {orders.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted">No orders match.</td></tr>}
          {orders.map((order) => <tr key={order.id} className="hover:bg-sand">
            <td className="px-4 py-3 whitespace-nowrap">{formatDateTimeWat(order.createdAt)}</td>
            <td className="px-4 py-3"><Link className="link" href={`/admin/users/${order.user.id}`}>{order.user.name}</Link><div className="text-xs text-muted">{order.user.email}</div></td>
            <td className="px-4 py-3 whitespace-nowrap">{formatNaira(order.amountKobo)}{order.discountCode && <div className="text-xs text-muted">code {order.discountCode}</div>}</td>
            <td className="px-4 py-3"><Badge tone={ORDER_TONE[order.status]}>{order.status.toLowerCase()}</Badge></td>
            <td className="px-4 py-3"><Link className="link font-mono text-xs" href={`/admin/payments/${order.id}`}>{order.reference}</Link></td>
          </tr>)}
        </tbody>
      </table>
    </div>
    {total > PAGE_SIZE && <nav aria-label="Pages" className="flex justify-between text-sm">{page > 1 ? <Link className="link" href={href({ page: String(page - 1) })}>Previous</Link> : <span />}<span className="text-muted">Page {page} of {Math.ceil(total / PAGE_SIZE)}</span>{page * PAGE_SIZE < total ? <Link className="link" href={href({ page: String(page + 1) })}>Next</Link> : <span />}</nav>}
  </div>;
}
