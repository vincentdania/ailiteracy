import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquareText } from "lucide-react";
import type { Prisma, SuggestionStatus, SuggestionType } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { STATUS_LABEL, SUGGESTION_TYPES, TYPE_LABEL } from "@/lib/suggestions";
import { formatDate } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Suggestions" };

const STATUSES = Object.keys(STATUS_LABEL) as SuggestionStatus[];

export default async function AdminSuggestionsPage({ searchParams }: { searchParams: Promise<{ status?: string; type?: string }> }) {
  await requirePermission("suggestions.manage", "/admin/suggestions");
  const query = await searchParams;
  const status = STATUSES.includes(query.status as SuggestionStatus) ? (query.status as SuggestionStatus) : undefined;
  const open = !query.status;
  const type = SUGGESTION_TYPES.some((item) => item.value === query.type) ? (query.type as SuggestionType) : undefined;
  const where: Prisma.SuggestionWhereInput = { duplicateOfId: null, ...(open ? { status: { in: ["NEW", "REVIEWED", "PLANNED"] } } : status ? { status } : {}), ...(type ? { type } : {}) };
  const [suggestions, counts] = await Promise.all([
    db.suggestion.findMany({ where, orderBy: [{ voteCount: "desc" }, { createdAt: "asc" }], take: 200, include: { user: { select: { name: true } }, module: { select: { weekNumber: true } } } }),
    db.suggestion.groupBy({ by: ["status"], where: { duplicateOfId: null }, _count: true }),
  ]);
  const count = (value: SuggestionStatus) => counts.find((row) => row.status === value)?._count ?? 0;
  const href = (changes: Record<string, string | undefined>) => {
    const params = new URLSearchParams(Object.entries({ status: query.status, type, ...changes }).filter((entry): entry is [string, string] => Boolean(entry[1])));
    return params.size ? `/admin/suggestions?${params}` : "/admin/suggestions";
  };
  const chip = (label: string, link: string, active: boolean) => <Link key={label} href={link} aria-current={active ? "page" : undefined} className={cn("rounded-full border px-3 py-1", active ? "border-ink bg-ink text-white" : "border-line hover:border-ink")}>{label}</Link>;
  return <div className="grid max-w-5xl gap-6">
    <PageHeader title="Feedback and suggestions" description="Most-voted first. Reply, mark what you'll cover, and link the live class that answered it." />
    <nav aria-label="Status" className="flex flex-wrap gap-2 text-sm">
      {chip(`Open (${count("NEW") + count("REVIEWED") + count("PLANNED")})`, href({ status: undefined }), open)}
      {STATUSES.map((value) => chip(`${STATUS_LABEL[value].label} (${count(value)})`, href({ status: value }), query.status === value))}
      {chip("All", href({ status: "all" }), query.status === "all")}
    </nav>
    <nav aria-label="Type" className="flex flex-wrap gap-2 text-sm">
      {chip("All types", href({ type: undefined }), !type)}
      {SUGGESTION_TYPES.map((item) => chip(item.label, href({ type: item.value }), type === item.value))}
    </nav>
    {suggestions.length === 0 ? <EmptyState icon={MessageSquareText} title="Nothing to review">New suggestions and feedback appear here.</EmptyState>
      : <ol className="grid gap-2">{suggestions.map((item) => <li key={item.id}><Link href={`/admin/suggestions/${item.id}`} className="card flex items-start gap-4 p-4 hover:border-ink">
        <span className="grid w-12 shrink-0 justify-items-center rounded-lg bg-sand py-1 text-sm font-semibold" aria-label={`${item.voteCount} votes`}>{item.voteCount}</span>
        <span className="grid min-w-0 gap-1">
          <span className="font-semibold break-words">{item.title}</span>
          <span className="flex flex-wrap items-center gap-2 text-xs text-muted"><Badge tone={STATUS_LABEL[item.status].tone}>{STATUS_LABEL[item.status].label}</Badge>{TYPE_LABEL[item.type]}{!item.isPublic && item.type !== "FEEDBACK" && <Badge tone="danger">Hidden</Badge>}{item.module?.weekNumber ? ` · Week ${item.module.weekNumber}` : ""} · {item.user.name} · {formatDate(item.createdAt)}{item.response ? " · replied" : ""}</span>
        </span>
      </Link></li>)}</ol>}
  </div>;
}
