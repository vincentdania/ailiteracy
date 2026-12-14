"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { signupAction, type FormState } from "@/app/actions/auth";
import { RecaptchaWidget } from "@/components/auth/recaptcha-widget";
import { Alert } from "@/components/ui/alert";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

const initial: FormState = { ok: false, message: "" };

export function SignupForm({ recaptchaSiteKey }: { recaptchaSiteKey?: string }) {
  const [state, action] = useActionState(signupAction, initial);
  if (state.ok) {
    return <div className="card grid gap-4 p-6" role="status">
      <MailCheck aria-hidden className="size-8 text-accent" />
      <h2 className="display text-2xl">Check your email</h2>
      <p className="text-muted">{state.message}</p>
      {state.devLink && <Alert tone="info" title="Local testing">Emails are not sent in this mode. <a className="link" href={state.devLink}>Open the confirmation link</a>.</Alert>}
      <p className="text-sm text-muted">Didn&apos;t get it? Check spam, or <Link className="link" href="/verify-email">send a new link</Link>.</p>
    </div>;
  }
  return <form action={action} className="grid gap-4" noValidate>
    {state.message && <Alert tone="danger" live>{state.message}</Alert>}
    <TextField label="Full name" name="name" autoComplete="name" required error={state.fieldErrors?.name} hint="This is the name printed on your certificate." />
    <TextField label="Email address" name="email" type="email" autoComplete="email" inputMode="email" required error={state.fieldErrors?.email} />
    <TextField label="Password" name="password" type="password" autoComplete="new-password" minLength={8} required error={state.fieldErrors?.password} hint="At least 8 characters." />
    <RecaptchaWidget key={state.message} siteKey={recaptchaSiteKey} />
    <SubmitButton size="lg" pendingText="Creating your account…">Create account</SubmitButton>
  </form>;
}
