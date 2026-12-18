import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { reverifyOrderAction } from "@/app/actions/admin/commerce";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { formatNaira } from "@/lib/money";
import { formatDateTimeWat } from "@/lib/time";
import { ORDER_TONE } from "@/lib/payments/labels";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePermission("payments.view", `/admin/payments/${id}`);
  const order = await db.order.findUnique({ where: { id: id.slice(0, 40) }, include: { user: { select: { id: true, name: true, email: true } }, enrollment: { select: { status: true } }, events: { orderBy: { receivedAt: "desc" }, select: { id: true, eventType: true, outcome: true, signatureValid: true, error: true, receivedAt: true } } } });
  if (!order) notFound();
  const facts: [string, React.ReactNode][] = [
    ["Student", <Link key="s" className="link" href={`/admin/users/${order.user.id}`}>{order.user.name} ({order.user.email})</Link>],
    ["Reference", <span key="r" className="font-mono text-sm">{order.reference}</span>],
    ["List price", formatNaira(order.listPriceKobo)],
    ["Discount", order.discountKobo ? `${formatNaira(order.discountKobo)}${order.discountCode ? ` (code ${order.discountCode})` : " (automatic)"}` : "None"],
    ["Charged", formatNaira(order.amountKobo)],
    ["Started", formatDateTimeWat(order.createdAt)],
    ["Paid", order.paidAt ? formatDateTimeWat(order.paidAt) : "Not paid"],
    ["Verified with Paystack", order.verifiedAt ? formatDateTimeWat(order.verifiedAt) : "No"],
    ["Paystack transaction", order.providerTxnId ?? "None"],
    ["Channel", order.channel ?? "Unknown"],
    ["Course access", order.enrollment ? order.enrollment.status.toLowerCase() : "None from this order"],
  ];
  return <div className="grid max-w-3xl gap-6">
    <Link href="/admin/payments" className="text-sm font-semibold text-muted hover:text-ink">← Payments</Link>
    <PageHeader title={formatNaira(order.amountKobo)} description={<span className="flex items-center gap-2"><Badge tone={ORDER_TONE[order.status]}>{order.status.toLowerCase()}</Badge>{order.failureReason && <span className="text-sm">{order.failureReason}</span>}</span>} />
    <section className="card p-5"><dl className="grid gap-3 sm:grid-cols-2">{facts.map(([label, value]) => <div key={label}><dt className="text-xs text-muted">{label}</dt><dd className="font-semibold break-words">{value}</dd></div>)}</dl></section>
    {order.status === "PENDING" && order.amountKobo > 0 && <section className="card grid gap-3 p-5">
      <h2 className="font-semibold">Check with Paystack</h2>
      <ActionForm action={reverifyOrderAction} submitLabel="Ask Paystack again" pendingText="Checking…" variant="secondary">
        <input type="hidden" name="orderId" value={order.id} />
        <p className="text-sm text-muted">Use this when a student says they paid but still has no access. Access is granted only if Paystack confirms the full amount in Naira.</p>
      </ActionForm>
    </section>}
    <section className="card grid gap-3 p-5" aria-labelledby="events">
      <h2 id="events" className="font-semibold">Paystack webhooks for this order</h2>
      {order.events.length === 0 ? <p className="text-sm text-muted">None received.</p> : <ul className="grid gap-2 text-sm">{order.events.map((event) => <li key={event.id} className="flex flex-wrap justify-between gap-2 border-b border-line pb-2"><span><span className="font-mono">{event.eventType}</span> · {event.outcome}{!event.signatureValid && <Badge tone="danger" className="ml-2">bad signature</Badge>}{event.error && <span className="text-danger"> · {event.error}</span>}</span><span className="text-muted">{formatDateTimeWat(event.receivedAt)}</span></li>)}</ul>}
    </section>
  </div>;
}
