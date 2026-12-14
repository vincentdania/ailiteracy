import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, description, actions, className }: { eyebrow?: string; title: string; description?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return <header className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
    <div className="grid max-w-2xl gap-2">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="display text-[2rem] sm:text-[2.5rem]">{title}</h1>
      {description && <div className="text-base text-muted">{description}</div>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </header>;
}
