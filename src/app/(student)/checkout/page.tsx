import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { startCheckoutAction } from "@/app/actions/checkout";
import { Alert } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { SubmitButton } from "@/components/ui/submit-button";
import { getActiveEnrollment, getFlagshipCourse } from "@/lib/course";
import { requireUser } from "@/lib/guards";
import { formatNaira } from "@/lib/money";
import { describeDiscount, normaliseCode, quoteCourse } from "@/lib/pricing";
import { paystackConfigured } from "@/lib/payments/paystack";
import { getSetting } from "@/lib/settings";

export const metadata: Metadata = { title: "Enrol", robots: { index: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ code?: string; error?: string; status?: string }> }) {
  const user = await requireUser("/checkout");
  const params = await searchParams;
  const course = await getFlagshipCourse();
  if (!course?.isPublished) return <div className="mx-auto max-w-2xl"><Alert tone="info" title="Enrolment opens soon">The course is being prepared. Please check back shortly.</Alert></div>;
  if (await getActiveEnrollment(user.id, course.id)) redirect("/dashboard");

  const code = normaliseCode(params.code).slice(0, 40);
  const [quote, refundPolicy] = await Promise.all([quoteCourse(course, code || null), getSetting("refund.policy")]);
  const statusMessage = params.status === "failed" ? "Your last payment didn't go through, and you were not charged for it. You can try again below." : params.status === "abandoned" ? "Your last payment wasn't completed. You can try again below." : null;
  const ready = paystackConfigured();

  return <div className="mx-auto grid max-w-4xl gap-8">
    <PageHeader eyebrow="Step 2 of 2" title="Complete your enrolment" description="Pay once and get immediate access to every lesson, live class and recording." />
    {statusMessage && <Alert tone="warning" live>{statusMessage}</Alert>}
    {params.error && <Alert tone="danger" live>{params.error}</Alert>}
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
      <section className="card grid gap-5 p-6" aria-labelledby="summary">
        <h2 id="summary" className="font-display text-xl font-semibold">Order summary</h2>
        <div className="grid gap-1">
          <p className="font-semibold">{course.title}</p>
          <p className="text-sm text-muted">One-time payment · Lifetime access · Self-paced with a recommended four-week pathway</p>
        </div>
        <dl className="grid gap-2 border-t border-line pt-4 text-base">
          <div className="flex justify-between"><dt className="text-muted">Course price</dt><dd>{formatNaira(quote.listPriceKobo)}</dd></div>
          {quote.discount && <div className="flex justify-between text-success"><dt>{quote.discount.code ? `Code ${quote.discount.code}` : quote.discount.name} ({describeDiscount(quote.discount)})</dt><dd>−{formatNaira(quote.discountKobo)}</dd></div>}
          <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold"><dt>Total today</dt><dd>{formatNaira(quote.amountKobo)}</dd></div>
        </dl>
        <form method="get" className="grid gap-2">
          <label htmlFor="code" className="text-sm font-semibold">Discount code</label>
          <div className="flex gap-2">
            <input id="code" name="code" defaultValue={code} autoComplete="off" autoCapitalize="characters" className="h-11 min-w-0 flex-1 rounded-xl border border-line-strong bg-surface px-4 uppercase" placeholder="Optional" />
            <button type="submit" className={buttonClasses({ variant: "secondary" })}>Apply</button>
          </div>
          {code && quote.codeError && <p className="text-sm font-semibold text-danger" role="status">{quote.codeError}</p>}
          {code && !quote.codeError && quote.discount?.code === code && <p className="text-sm font-semibold text-success" role="status">Code applied.</p>}
        </form>
      </section>
      <section className="card grid gap-4 p-6" aria-labelledby="pay">
        <h2 id="pay" className="font-display text-xl font-semibold">Payment</h2>
        <p className="text-sm text-muted">You&apos;ll be taken to Paystack to pay securely by card, bank transfer or USSD. Your access starts as soon as Paystack confirms the payment.</p>
        {ready ? <form action={startCheckoutAction}>
          <input type="hidden" name="code" value={quote.discount?.code ?? ""} />
          <SubmitButton size="lg" className="w-full" pendingText="Opening Paystack…">{quote.amountKobo === 0 ? "Enrol for free" : `Pay ${formatNaira(quote.amountKobo)}`}</SubmitButton>
        </form> : <Alert tone="warning" title="Payments are not set up">This environment has no Paystack key. Add PAYSTACK_SECRET_KEY to take payments.</Alert>}
        <p className="flex items-center gap-2 text-xs text-muted"><Lock aria-hidden className="size-4" />Secured by Paystack. We never see or store your card details.</p>
        <p className="flex items-start gap-2 text-xs text-muted"><ShieldCheck aria-hidden className="size-4 shrink-0" />{refundPolicy}</p>
      </section>
    </div>
    <p className="text-sm text-muted">Signed in as {user.email}. <Link className="link" href="/dashboard">Back to dashboard</Link></p>
  </div>;
}
