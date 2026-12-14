import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "info" | "success" | "warning" | "danger";

const tones: Record<Tone, { box: string; Icon: typeof Info }> = {
  info: { box: "border-[#cdd9ea] bg-info-soft text-ink", Icon: Info },
  success: { box: "border-[#b9dcc8] bg-success-soft text-success", Icon: CheckCircle2 },
  warning: { box: "border-[#ecd9a8] bg-warning-soft text-warning", Icon: TriangleAlert },
  danger: { box: "border-[#f1c2bf] bg-danger-soft text-danger", Icon: AlertCircle },
};

export function Alert({ tone = "info", title, children, className, live = false }: { tone?: Tone; title?: string; children?: React.ReactNode; className?: string; live?: boolean }) {
  const { box, Icon } = tones[tone];
  return <div role={live ? (tone === "danger" ? "alert" : "status") : undefined} className={cn("flex gap-3 rounded-xl border px-4 py-3 text-sm", box, className)}>
    <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
    <div className="grid gap-0.5">{title && <p className="font-semibold">{title}</p>}{children && <div className="text-[0.95rem] leading-relaxed">{children}</div>}</div>
  </div>;
}
