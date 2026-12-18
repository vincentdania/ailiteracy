import { useId, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const control = "w-full rounded-xl border bg-surface px-4 text-base text-ink placeholder:text-subtle transition-colors focus:border-ink focus:outline-none";
const controlState = (error?: string) => (error ? "border-danger" : "border-line-strong hover:border-[#b6ab9b]");

type FieldShell = { label: string; hint?: string; error?: string; className?: string };

function Shell({ id, label, hint, error, className, children }: FieldShell & { id: string; children: React.ReactNode }) {
  return <div className={cn("grid gap-1.5", className)}>
    <label htmlFor={id} className="text-sm font-semibold text-ink">{label}</label>
    {children}
    {hint && !error && <p id={`${id}-hint`} className="text-xs text-muted">{hint}</p>}
    {error && <p id={`${id}-error`} className="text-xs font-semibold text-danger">{error}</p>}
  </div>;
}

function describedBy(id: string, hint?: string, error?: string) {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined;
}

export function TextField({ label, hint, error, className, id, ...props }: FieldShell & InputHTMLAttributes<HTMLInputElement>) {
  const generated = useId();
  const fieldId = id ?? generated;
  return <Shell id={fieldId} label={label} hint={hint} error={error} className={className}>
    <input id={fieldId} aria-invalid={Boolean(error)} aria-describedby={describedBy(fieldId, hint, error)} className={cn(control, controlState(error), "h-12")} {...props} />
  </Shell>;
}

export function TextAreaField({ label, hint, error, className, id, ...props }: FieldShell & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const generated = useId();
  const fieldId = id ?? generated;
  return <Shell id={fieldId} label={label} hint={hint} error={error} className={className}>
    <textarea id={fieldId} aria-invalid={Boolean(error)} aria-describedby={describedBy(fieldId, hint, error)} className={cn(control, controlState(error), "min-h-32 py-3 leading-relaxed")} {...props} />
  </Shell>;
}

export function SelectField({ label, hint, error, className, id, children, ...props }: FieldShell & SelectHTMLAttributes<HTMLSelectElement>) {
  const generated = useId();
  const fieldId = id ?? generated;
  return <Shell id={fieldId} label={label} hint={hint} error={error} className={className}>
    <select id={fieldId} aria-invalid={Boolean(error)} aria-describedby={describedBy(fieldId, hint, error)} className={cn(control, controlState(error), "h-12 pr-10")} {...props}>{children}</select>
  </Shell>;
}

export function CheckboxField({ label, hint, className, id, ...props }: { label: string; hint?: string; className?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const generated = useId();
  const fieldId = id ?? generated;
  return <div className={cn("flex items-start gap-3", className)}>
    <input id={fieldId} type="checkbox" className="mt-1 size-5 shrink-0 rounded border-line-strong accent-ink" {...props} />
    <label htmlFor={fieldId} className="grid gap-0.5"><span className="text-sm font-semibold text-ink">{label}</span>{hint && <span className="text-xs text-muted">{hint}</span>}</label>
  </div>;
}
