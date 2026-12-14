import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PaymentStatus } from "@/components/checkout/payment-status";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { verifyAndApply } from "@/lib/payments/orders";

export const metadata: Metadata = { title: "Confirming payment", robots: { index: false } };

/** Paystack returns the student here. The page shows status only; it never grants access by itself. */
export default async function CheckoutCompletePage({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string }> }) {
  const params = await searchParams;
  const reference = (params.reference ?? params.trxref ?? "").slice(0, 120);
  const user = await requireUser(`/checkout/complete?reference=${encodeURIComponent(reference)}`);
  if (!reference) redirect("/checkout");
  let order = await db.order.findUnique({ where: { reference } });
  if (!order || order.userId !== user.id) notFound();
  if (order.status === "PENDING") {
    try { await verifyAndApply(reference); } catch (error) { console.warn("Callback verification failed", reference, error instanceof Error ? error.message : error); }
    order = await db.order.findUniqueOrThrow({ where: { reference } });
  }
  if (order.status === "SUCCESS") redirect("/welcome");
  return <div className="mx-auto grid max-w-xl gap-6">
    <PageHeader eyebrow="Payment" title="Almost there" />
    <div className="card p-6"><PaymentStatus reference={reference} initial={order.status} /></div>
    <p className="text-xs text-subtle">Payment reference: <span className="font-mono">{reference}</span></p>
  </div>;
}
