"use client";

import { useFormStatus } from "react-dom";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";

/** A submit button that disables itself and shows progress while its form is sending. */
export function SubmitButton({ children, pendingText, variant, size, className }: { children: React.ReactNode; pendingText?: string; variant?: ButtonVariant; size?: ButtonSize; className?: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" variant={variant} size={size} className={className} disabled={pending} aria-disabled={pending}>
    {pending && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}
    {pending ? (pendingText ?? "Please wait…") : children}
  </Button>;
}
