import type { Metadata } from "next";
import Link from "next/link";
import { forgotPasswordAction } from "@/app/actions/auth";
import { EmailForm } from "@/components/auth/email-form";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return <>
    <h1 className="display text-[2.1rem]">Reset your password</h1>
    <p className="mt-2 mb-7 text-muted">Enter the email you signed up with and we&apos;ll send you a link to choose a new password.</p>
    <EmailForm action={forgotPasswordAction} submitLabel="Email me a reset link" />
    <p className="mt-6 text-center text-sm text-muted"><Link className="link" href="/login">Back to sign in</Link></p>
  </>;
}
