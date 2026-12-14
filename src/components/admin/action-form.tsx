"use client";

import { useActionState } from "react";
import type { AdminActionState } from "@/app/actions/admin/users";
import { Alert } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import type { ButtonVariant } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const initial: AdminActionState = { ok: false, message: "" };

/** A small admin form that shows its own success or error message. */
export function ActionForm({ action, submitLabel, pendingText, variant, children, className }: {
  action: (state: AdminActionState, data: FormData) => Promise<AdminActionState>;
  submitLabel: string;
  pendingText?: string;
  variant?: ButtonVariant;
  children?: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, initial);
  return <form action={formAction} className={cn("grid gap-3", className)}>
    {children}
    {state.message && <Alert tone={state.ok ? "success" : "danger"} live>{state.message}</Alert>}
    <div><SubmitButton variant={variant} pendingText={pendingText}>{submitLabel}</SubmitButton></div>
  </form>;
}
