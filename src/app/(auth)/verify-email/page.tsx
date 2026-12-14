import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { resendVerificationAction } from "@/app/actions/auth";
import { EmailForm } from "@/components/auth/email-form";
import { buttonClasses } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { consumeToken } from "@/lib/account-tokens";
import { db } from "@/lib/db";
import { sendTemplatedEmail } from "@/lib/email/send";
import { siteUrl } from "@/lib/utils";
import { FLAGSHIP_COURSE_SLUG } from "@/lib/course";

export const metadata: Metadata = { title: "Confirm your email", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string; email?: string }> }) {
  const { token, email } = await searchParams;
  if (token) {
    const userId = await consumeToken("verify", token);
    if (userId) {
      const user = await db.user.update({ where: { id: userId }, data: { emailVerified: new Date() } });
      const course = await db.course.findUnique({ where: { slug: FLAGSHIP_COURSE_SLUG }, select: { title: true } });
      await sendTemplatedEmail({ template: "welcome", to: user.email, userId: user.id, dedupeKey: `welcome:${user.id}`, variables: { name: user.name, courseTitle: course?.title ?? "Personal AI Agents Masterclass", checkoutUrl: siteUrl("/dashboard") } });
      return <div className="grid gap-4">
        <CheckCircle2 aria-hidden className="size-10 text-success" />
        <h1 className="display text-[2.1rem]">Email confirmed</h1>
        <p className="text-muted">Your account is ready. Sign in to continue to enrolment.</p>
        <Link href="/login?next=/dashboard" className={buttonClasses({ size: "lg" })}>Sign in</Link>
      </div>;
    }
  }
  return <>
    <h1 className="display text-[2.1rem]">{token ? "This link has expired" : "Confirm your email"}</h1>
    {token && <Alert tone="warning" className="mt-4">Confirmation links work for 1 hour and only once. Enter your email to get a new one.</Alert>}
    <p className="mt-3 mb-6 text-muted">We&apos;ll send a new confirmation link to your inbox.</p>
    <EmailForm action={resendVerificationAction} submitLabel="Send a new link" defaultEmail={email} />
    <p className="mt-6 text-center text-sm text-muted">Already confirmed? <Link className="link" href="/login">Sign in</Link></p>
  </>;
}
