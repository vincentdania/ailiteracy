export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: React.ReactNode }) {
  return <div className="card grid gap-1 p-5">
    <p className="text-sm text-muted">{label}</p>
    <p className="font-display text-3xl font-bold tracking-tight text-ink">{value}</p>
    {hint && <p className="text-xs text-subtle">{hint}</p>}
  </div>;
}
