import { cn } from "@/lib/utils";

/** An accessible progress bar. `value` is 0 to 100. */
export function ProgressBar({ value, label, className, showValue = false }: { value: number; label: string; className?: string; showValue?: boolean }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return <div className={cn("grid gap-1.5", className)}>
    {showValue && <div className="flex justify-between text-sm"><span className="text-muted">{label}</span><span className="font-semibold">{clamped}%</span></div>}
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={clamped} className="h-2.5 overflow-hidden rounded-full bg-[#ece5da]">
      <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${clamped}%` }} />
    </div>
  </div>;
}
