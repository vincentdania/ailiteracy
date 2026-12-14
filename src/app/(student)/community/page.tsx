import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronUp, MessageSquareText, MessagesSquare } from "lucide-react";
import { createSuggestionAction, toggleVoteAction } from "@/app/actions/suggestions";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { hasCourseAccess } from "@/lib/learning";
import { getSettings } from "@/lib/settings";
import { STATUS_LABEL, SUGGESTION_TYPES, TYPE_LABEL } from "@/lib/suggestions";
import { formatDate } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Prisma, SuggestionType } from "@prisma/client";

export const metadata: Metadata = { title: "Community and suggestions", robots: { index: false } };

const PAGE_SIZE = 30;

export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ sort?: string; type?: string; page?: string }> }) {
  const user = await requireUser("/community");
  const course = await getFlagshipCourse();
  if (!course) redirect("/dashboard");
  if (!(await hasCourseAccess(user, course.id))) redirect("/checkout");
  const query = await searchParams;
  const sort = query.sort === "new" ? "new" : "top";
  const type = SUGGESTION_TYPES.some((item) => item.value === query.type && item.value !== "FEEDBACK") ? (query.type as SuggestionType) : undefined;
  const page = Math.max(1, Math.min(100, Number(query.page) || 1));

  const where: Prisma.SuggestionWhereInput = { courseId: course.id, isPublic: true, duplicateOfId: null, ...(type ? { type } : {}) };
  const [settings, modules, suggestions, total, myVotes, privateFeedback] = await Promise.all([
    getSettings(["community.telegramUrl", "community.message"] as const),
    db.module.findMany({ where: { courseId: course.id, isPublished: true }, orderBy: { position: "asc" }, select: { id: true, weekNumber: true, title: true } }),
    db.suggestion.findMany({
      where,
      orderBy: sort === "top" ? [{ status: "asc" }, { voteCount: "desc" }, { createdAt: "desc" }] : [{ createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { user: { select: { name: true } }, module: { select: { weekNumber: true } }, liveClass: { select: { id: true, title: true } } },
    }),
    db.suggestion.count({ where }),
    db.suggestionVote.findMany({ where: { userId: user.id, suggestion: { courseId: course.id } }, select: { suggestionId: true } }),
    db.suggestion.findMany({ where: { courseId: course.id, userId: user.id, isPublic: false }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const voted = new Set(myVotes.map((vote) => vote.suggestionId));
  const telegramUrl = settings["community.telegramUrl"];
  const filterHref = (changes: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const next = { sort, type, ...changes };
    if (next.sort && next.sort !== "top") params.set("sort", next.sort);
    if (next.type) params.set("type", next.type);
    const text = params.toString();
    return text ? `/community?${text}` : "/community";
  };

  return <div className="mx-auto grid max-w-4xl gap-10">
    <PageHeader eyebrow="Community" title="Feedback and class suggestions" description="Suggest topics and demos for the live classes, ask questions, and upvote what you'd like covered. The Hyrax team reviews the board every week." />

    {telegramUrl && <section className="card flex flex-wrap items-center justify-between gap-4 p-6" aria-labelledby="telegram">
      <div className="flex max-w-xl gap-4"><MessagesSquare aria-hidden className="mt-1 size-6 shrink-0 text-accent" /><div><h2 id="telegram" className="font-semibold">Student community on Telegram</h2><p className="text-sm text-muted">{settings["community.message"]}</p></div></div>
      <a href={telegramUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "secondary" })}>Open Telegram</a>
    </section>}

    <section className="card grid gap-4 p-6" aria-labelledby="suggest">
      <h2 id="suggest" className="font-display text-xl font-semibold">Post a suggestion</h2>
      <ActionForm action={createSuggestionAction} submitLabel="Post" pendingText="Posting…">
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField label="What is it?" name="type" defaultValue="TOPIC">{SUGGESTION_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</SelectField>
          <SelectField label="Related week (optional)" name="moduleId" defaultValue=""><option value="">Not about one week</option>{modules.map((item) => <option key={item.id} value={item.id}>Week {item.weekNumber}: {item.title}</option>)}</SelectField>
        </div>
        <TextField label="Title" name="title" required minLength={8} maxLength={140} placeholder="For example: Show how to connect Hermes to Google Calendar" />
        <TextAreaField label="Details (optional)" name="details" rows={4} maxLength={2000} hint="Topics, demos, questions and difficulties are visible to classmates with your first name. Private feedback is only seen by the Hyrax team." />
      </ActionForm>
    </section>

    <section className="grid gap-4" aria-labelledby="board">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="board" className="font-display text-2xl font-semibold">Suggestion board</h2>
        <nav aria-label="Sort" className="flex gap-1 rounded-xl bg-sand p-1 text-sm font-semibold">
          {(["top", "new"] as const).map((value) => <Link key={value} href={filterHref({ sort: value })} aria-current={sort === value ? "page" : undefined} className={cn("rounded-lg px-3 py-1.5", sort === value ? "bg-surface shadow-sm" : "text-muted hover:text-ink")}>{value === "top" ? "Most votes" : "Newest"}</Link>)}
        </nav>
      </div>
      <nav aria-label="Filter by type" className="flex flex-wrap gap-2 text-sm">
        <Link href={filterHref({ type: undefined })} aria-current={!type ? "page" : undefined} className={cn("rounded-full border px-3 py-1", !type ? "border-ink bg-ink text-white" : "border-line hover:border-ink")}>All</Link>
        {SUGGESTION_TYPES.filter((item) => item.value !== "FEEDBACK").map((item) => <Link key={item.value} href={filterHref({ type: item.value })} aria-current={type === item.value ? "page" : undefined} className={cn("rounded-full border px-3 py-1", type === item.value ? "border-ink bg-ink text-white" : "border-line hover:border-ink")}>{item.label}</Link>)}
      </nav>
      {suggestions.length === 0 ? <EmptyState icon={MessageSquareText} title="Nothing here yet">Be the first to suggest a topic for the next live class.</EmptyState>
        : <ol className="grid gap-3">{suggestions.map((item) => {
          const hasVoted = voted.has(item.id);
          const status = STATUS_LABEL[item.status];
          return <li key={item.id} className="card flex gap-4 p-5">
            <form action={toggleVoteAction} className="shrink-0">
              <input type="hidden" name="suggestionId" value={item.id} />
              <button type="submit" aria-pressed={hasVoted} aria-label={`${hasVoted ? "Remove your upvote from" : "Upvote"} "${item.title}". ${item.voteCount} ${item.voteCount === 1 ? "vote" : "votes"}`} className={cn("grid w-14 justify-items-center rounded-xl border px-2 py-2 text-sm font-semibold transition-colors", hasVoted ? "border-accent bg-accent-soft text-ink" : "border-line hover:border-ink")}>
                <ChevronUp aria-hidden className="size-5" />{item.voteCount}
              </button>
            </form>
            <div className="grid min-w-0 gap-2">
              <div className="flex flex-wrap items-center gap-2"><Badge tone={status.tone}>{status.label}</Badge><span className="text-xs text-muted">{TYPE_LABEL[item.type]}{item.module?.weekNumber ? ` · Week ${item.module.weekNumber}` : ""} · {item.user.name.split(" ")[0]} · {formatDate(item.createdAt)}</span></div>
              <h3 className="font-semibold break-words">{item.title}</h3>
              {item.details && <p className="text-sm whitespace-pre-line text-body break-words">{item.details}</p>}
              {(item.response || item.liveClass) && <div className="rounded-xl bg-sand p-3 text-sm">
                <p className="font-semibold">Hyrax team</p>
                {item.response && <p className="whitespace-pre-line text-body">{item.response}</p>}
                {item.liveClass && <p className="mt-1">Covered in <Link className="link" href={`/live/${item.liveClass.id}`}>{item.liveClass.title}</Link></p>}
              </div>}
            </div>
          </li>;
        })}</ol>}
      {total > PAGE_SIZE && <nav aria-label="Pages" className="flex justify-between text-sm">
        {page > 1 ? <Link className="link" href={`${filterHref({})}${filterHref({}).includes("?") ? "&" : "?"}page=${page - 1}`}>Previous</Link> : <span />}
        {page * PAGE_SIZE < total ? <Link className="link" href={`${filterHref({})}${filterHref({}).includes("?") ? "&" : "?"}page=${page + 1}`}>Next</Link> : <span />}
      </nav>}
    </section>

    {privateFeedback.length > 0 && <section className="grid gap-3" aria-labelledby="private">
      <h2 id="private" className="font-display text-xl font-semibold">Your private feedback</h2>
      <ul className="grid gap-3">{privateFeedback.map((item) => <li key={item.id} className="card grid gap-2 p-5">
        <div className="flex flex-wrap items-center gap-2"><Badge tone={STATUS_LABEL[item.status].tone}>{STATUS_LABEL[item.status].label}</Badge><span className="text-xs text-muted">{formatDate(item.createdAt)}</span></div>
        <p className="font-semibold">{item.title}</p>
        {item.details && <p className="text-sm whitespace-pre-line text-body">{item.details}</p>}
        {item.response && <div className="rounded-xl bg-sand p-3 text-sm"><p className="font-semibold">Hyrax team</p><p className="whitespace-pre-line">{item.response}</p></div>}
      </li>)}</ul>
    </section>}
  </div>;
}
