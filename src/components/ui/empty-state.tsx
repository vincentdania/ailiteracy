import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({ icon: Icon, title, children, action, className }: { icon?: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return <div className={cn("grid justify-items-start gap-2 rounded-card border border-dashed border-line-strong bg-surface/60 p-6", className)}>
    {Icon && <Icon aria-hidden className="size-6 text-accent" />}
    <p className="font-semibold text-ink">{title}</p>
    {children && <div className="text-sm text-muted">{children}</div>}
    {action && <div className="mt-2">{action}</div>}
  </div>;
}
