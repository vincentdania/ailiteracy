import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions/auth";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { RecaptchaWidget } from "@/components/auth/recaptcha-widget";
import { Alert } from "@/components/ui/alert";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { googleEnabled } from "@/lib/auth";
import { getCurrentUser } from "@/lib/guards";
import { safeRedirectPath } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in", description: "Sign in to Learn Hyrax." };

const ERRORS: Record<string, string> = {
  credentials: "That email and password don't match. Check them and try again.",
  unverified: "Please confirm your email address first. We can send you a new link.",
  suspended: "This account has been suspended. Contact support if you think this is a mistake.",
  rate_limited: "Too many sign-in attempts. Wait 15 minutes, or reset your password.",
  recaptcha: "Please complete the security check, then sign in again.",
  google_unverified: "Google did not confirm that email address. Try another sign-in method.",
  OAuthAccountNotLinked: "Sign in with your email and password instead.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; email?: string; code?: string }> }) {
  const params = await searchParams;
  const next = safeRedirectPath(params.next);
  if (await getCurrentUser()) redirect(next);
  const errorKey = params.error === "CredentialsSignin" ? (params.code ?? "credentials") : params.error;
  const error = errorKey ? (ERRORS[errorKey] ?? "Something went wrong. Please try again.") : null;
  return <>
    <h1 className="display text-[2.1rem]">Welcome back</h1>
    <p className="mt-2 mb-7 text-muted">Sign in to continue your course.</p>
    {googleEnabled && <><GoogleButton next={next} /><OrDivider /></>}
    <form action={loginAction} className="grid gap-4">
      {error && <Alert tone="danger" live>{error}{errorKey === "unverified" && <> <Link className="link" href={`/verify-email?email=${encodeURIComponent(params.email ?? "")}`}>Send a new link</Link></>}</Alert>}
      <input type="hidden" name="next" value={next} />
      <TextField label="Email address" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={params.email} />
      <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
      <div className="-mt-1 text-right text-sm"><Link className="link" href="/forgot-password">Forgot password?</Link></div>
      <RecaptchaWidget siteKey={process.env.RECAPTCHA_SITE_KEY} />
      <SubmitButton size="lg" pendingText="Signing in…">Sign in</SubmitButton>
    </form>
    <p className="mt-6 text-center text-sm text-muted">New to Learn Hyrax? <Link className="link" href="/signup">Create an account</Link></p>
  </>;
}
