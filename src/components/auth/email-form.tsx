"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions/auth";
import { Alert } from "@/components/ui/alert";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

const initial: FormState = { ok: false, message: "" };

/** A one-field email form shared by "forgot password" and "resend confirmation". */
export function EmailForm({ action, submitLabel, defaultEmail }: { action: (state: FormState, data: FormData) => Promise<FormState>; submitLabel: string; defaultEmail?: string }) {
  const [state, formAction] = useActionState(action, initial);
  return <form action={formAction} className="grid gap-4">
    {state.message && <Alert tone={state.ok ? "success" : "danger"} live>{state.message}{state.devLink && <> <a className="link" href={state.devLink}>Open the link (local testing)</a></>}</Alert>}
    <TextField label="Email address" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={defaultEmail} />
    <SubmitButton size="lg" pendingText="Sending…">{submitLabel}</SubmitButton>
  </form>;
}
