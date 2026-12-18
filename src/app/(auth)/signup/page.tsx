import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { SignupForm } from "@/components/auth/signup-form";
import { googleEnabled } from "@/lib/auth";
import { getCurrentUser } from "@/lib/guards";

export const metadata: Metadata = { title: "Create your account", description: "Create your Learn Hyrax account to enrol in the Personal AI Agents Masterclass." };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return <>
    <p className="eyebrow">Step 1 of 2</p>
    <h1 className="display mt-2 text-[2.1rem]">Create your account</h1>
    <p className="mt-2 mb-7 text-muted">Next you&apos;ll pay securely with Paystack and get instant access to the full course.</p>
    {googleEnabled && <><GoogleButton next="/dashboard" label="Sign up with Google" /><OrDivider /></>}
    <SignupForm recaptchaSiteKey={process.env.RECAPTCHA_SITE_KEY} />
    <p className="mt-6 text-center text-sm text-muted">Already have an account? <Link className="link" href="/login">Sign in</Link></p>
  </>;
}
