"use client";

import { useId, useState } from "react";
import { LessonContent } from "@/components/learning/lesson-content";
import { cn } from "@/lib/utils";

/** A Markdown textarea with a Write / Preview switch. The preview uses the student lesson renderer. */
export function MarkdownEditor({ name, label, defaultValue = "", rows = 24, maxLength, hint }: { name: string; label: string; defaultValue?: string; rows?: number; maxLength?: number; hint?: string }) {
  const id = useId();
  const [value, setValue] = useState(defaultValue);
  const [tab, setTab] = useState<"write" | "preview">("write");
  return <div className="grid gap-1.5">
    <div className="flex flex-wrap items-end justify-between gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-ink">{label}</label>
      <div role="tablist" aria-label="Editor view" className="flex gap-1 rounded-lg bg-sand p-1 text-sm font-semibold">
        {(["write", "preview"] as const).map((item) => <button key={item} type="button" role="tab" aria-selected={tab === item} onClick={() => setTab(item)} className={cn("rounded-md px-3 py-1", tab === item ? "bg-surface shadow-sm" : "text-muted hover:text-ink")}>{item === "write" ? "Write" : "Preview"}</button>)}
      </div>
    </div>
    <textarea id={id} name={name} rows={rows} maxLength={maxLength} value={value} onChange={(event) => setValue(event.target.value)} spellCheck className={cn("rounded-xl border border-line-strong bg-surface px-4 py-3 font-mono text-sm leading-relaxed", tab === "preview" && "hidden")} aria-describedby={hint ? `${id}-hint` : undefined} />
    {tab === "preview" && <div className="max-h-[70vh] overflow-auto rounded-xl border border-line bg-surface p-5">{value.trim() ? <LessonContent markdown={value} /> : <p className="text-muted">Nothing to preview yet.</p>}</div>}
    {hint && <p id={`${id}-hint`} className="text-xs text-muted">{hint}</p>}
  </div>;
}
