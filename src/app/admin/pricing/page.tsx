import type { Metadata } from "next";
import { setCoursePriceAction } from "@/app/actions/admin/commerce";
import { ActionForm } from "@/components/admin/action-form";
import { DiscountForm } from "@/components/admin/discount-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { TextField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { formatNaira, koboToNaira } from "@/lib/money";
import { describeDiscount, discountUsable, quoteCourse } from "@/lib/pricing";
import { formatDateTimeWat } from "@/lib/time";

export const metadata: Metadata = { title: "Pricing and discounts" };

export default async function PricingPage() {
  await requirePermission("pricing.manage", "/admin/pricing");
  const course = await getFlagshipCourse();
  if (!course) return <Alert tone="warning">The course has not been set up.</Alert>;
  const [discounts, quote] = await Promise.all([db.discount.findMany({ orderBy: [{ isActive: "desc" }, { createdAt: "desc" }] }), quoteCourse(course)]);
  return <div className="grid max-w-4xl gap-8">
    <PageHeader title="Pricing and discounts" description="One-time payment through Paystack. Price changes apply to new checkouts; payments already started keep their amount." />
    <section className="card grid gap-4 p-5 sm:p-6" aria-labelledby="price">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="price" className="font-display text-lg font-semibold">Course price</h2>
        <p className="text-sm text-muted">Students pay now: <span className="font-semibold text-ink">{formatNaira(quote.amountKobo)}</span>{quote.discount && ` (${quote.discount.name}, ${describeDiscount(quote.discount)})`}</p>
      </div>
      <ActionForm action={setCoursePriceAction} submitLabel="Update price" pendingText="Saving…">
        <TextField label="Price in Naira" name="naira" type="number" min={50} step={50} required defaultValue={koboToNaira(course.priceKobo)} className="max-w-60" hint={`Currently ${formatNaira(course.priceKobo)}.`} />
      </ActionForm>
    </section>
    <section className="grid gap-4" aria-labelledby="discounts">
      <h2 id="discounts" className="font-display text-xl font-semibold">Discounts</h2>
      <p className="-mt-2 text-sm text-muted">At checkout the single best offer applies: a valid code the student types, or an automatic promotion. Uses are counted only when a payment succeeds.</p>
      {discounts.map((discount) => {
        const problem = discountUsable(discount, course.id);
        return <details key={discount.id} className="card p-5">
          <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
            <span className="grid gap-0.5"><span className="font-semibold">{discount.name} {discount.code ? <span className="font-mono text-sm">· {discount.code}</span> : <span className="text-sm text-muted">· automatic</span>}</span><span className="text-xs text-muted">{describeDiscount(discount)} · used {discount.redemptionCount}{discount.maxRedemptions ? ` of ${discount.maxRedemptions}` : ""}{discount.endsAt ? ` · ends ${formatDateTimeWat(discount.endsAt)}` : ""}</span></span>
            {problem ? <Badge tone="neutral">{problem.replace(/^This code (is |has )?/, "").replace(/\.$/, "")}</Badge> : <Badge tone="success">Live</Badge>}
          </summary>
          <div className="mt-4"><DiscountForm discount={discount} /></div>
        </details>;
      })}
      <div className="card grid gap-3 border-dashed p-5 sm:p-6"><h3 className="font-semibold">New discount</h3><DiscountForm /></div>
    </section>
  </div>;
}
