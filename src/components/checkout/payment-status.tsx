"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";

type Status = "PENDING" | "SUCCESS" | "FAILED" | "ABANDONED";

/** Polls the server, which checks with Paystack, until the payment is final. */
export function PaymentStatus({ reference, initial }: { reference: string; initial: Status }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>(initial);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (status === "SUCCESS") { router.replace("/welcome"); return; }
    if (status !== "PENDING" || attempts >= 40) return;
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/orders/${encodeURIComponent(reference)}`, { cache: "no-store" });
        if (response.ok) setStatus(((await response.json()) as { status: Status }).status);
      } finally {
        setAttempts((value) => value + 1);
      }
    }, attempts < 10 ? 2000 : 5000);
    return () => window.clearTimeout(timer);
  }, [status, attempts, reference, router]);

  if (status === "SUCCESS") return <Alert tone="success" title="Payment confirmed" live>Taking you to your course…</Alert>;
  if (status === "FAILED" || status === "ABANDONED") return <div className="grid gap-4">
    <Alert tone="warning" title={status === "FAILED" ? "The payment didn't go through" : "The payment wasn't completed"} live>You have not been charged for this attempt. You can try again whenever you are ready.</Alert>
    <Link href={`/checkout?status=${status.toLowerCase()}`} className={buttonClasses({ size: "lg" })}>Try again</Link>
  </div>;
  if (attempts >= 40) return <div className="grid gap-4">
    <Alert tone="info" title="Still waiting for Paystack">This can take a few minutes for bank transfers. We&apos;ll email you as soon as it&apos;s confirmed, and your dashboard will update by itself.</Alert>
    <Link href="/dashboard" className={buttonClasses({ variant: "secondary" })}>Go to my dashboard</Link>
  </div>;
  return <div className="grid gap-3" role="status" aria-live="polite">
    <div className="flex items-center gap-3"><span aria-hidden className="size-5 animate-spin rounded-full border-2 border-ink border-r-transparent" /><p className="font-semibold">Confirming your payment with Paystack…</p></div>
    <p className="text-sm text-muted">Please keep this page open. It usually takes a few seconds.</p>
  </div>;
}
