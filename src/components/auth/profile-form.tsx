"use client";

import { useActionState } from "react";
import { updateProfileAction } from "@/app/actions/account";
import type { FormState } from "@/app/actions/auth";
import { Alert } from "@/components/ui/alert";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

const initial: FormState = { ok: false, message: "" };

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action] = useActionState(updateProfileAction, initial);
  return <form action={action} className="grid gap-4">
    {state.message && <Alert tone={state.ok ? "success" : "danger"} live>{state.message}</Alert>}
    <TextField label="Full name" name="name" defaultValue={name} required autoComplete="name" error={state.fieldErrors?.name} hint="Printed on your certificate exactly as written here." />
    <TextField label="Email address" name="email" defaultValue={email} disabled hint="Contact support to change your email address." />
    <div><SubmitButton pendingText="Saving…">Save changes</SubmitButton></div>
  </form>;
}
