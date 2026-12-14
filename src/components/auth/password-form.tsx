"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { FormState } from "@/app/actions/auth";
import { Alert } from "@/components/ui/alert";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

const initial: FormState = { ok: false, message: "" };

/** Used both for resetting a forgotten password (with a token) and changing it when signed in. */
export function PasswordForm({ action, token, requireCurrent = false, successHref = "/login" }: { action: (state: FormState, data: FormData) => Promise<FormState>; token?: string; requireCurrent?: boolean; successHref?: string }) {
  const [state, formAction] = useActionState(action, initial);
  if (state.ok) return <Alert tone="success" title="Password updated" live>{state.message} <Link className="link" href={successHref}>Sign in</Link></Alert>;
  return <form action={formAction} className="grid gap-4">
    {state.message && <Alert tone="danger" live>{state.message}</Alert>}
    {token && <input type="hidden" name="token" value={token} />}
    {requireCurrent && <TextField label="Current password" name="current" type="password" autoComplete="current-password" required error={state.fieldErrors?.current} />}
    <TextField label="New password" name="password" type="password" autoComplete="new-password" minLength={8} required error={state.fieldErrors?.password} hint="At least 8 characters." />
    <TextField label="Confirm new password" name="confirm" type="password" autoComplete="new-password" required error={state.fieldErrors?.confirm} />
    <SubmitButton pendingText="Saving…">Save new password</SubmitButton>
  </form>;
}
