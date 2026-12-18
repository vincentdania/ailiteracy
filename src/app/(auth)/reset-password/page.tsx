import type { Metadata } from "next";
import Link from "next/link";
import { resetPasswordAction } from "@/app/actions/auth";
import { PasswordForm } from "@/components/auth/password-form";
import { Alert } from "@/components/ui/alert";
import { peekResetToken } from "@/lib/account-tokens";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const valid = token ? await peekResetToken(token) : false;
  return <>
    <h1 className="display text-[2.1rem]">Choose a new password</h1>
    <div className="mt-6">
      {valid && token
        ? <PasswordForm action={resetPasswordAction} token={token} />
        : <Alert tone="warning" title="This link has expired or was already used">Reset links work for 1 hour and only once. <Link className="link" href="/forgot-password">Ask for a new link</Link>.</Alert>}
    </div>
  </>;
}
