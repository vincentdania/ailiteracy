import Link from "next/link";
import { Award, CheckCircle2, Circle, ClipboardCheck, ClipboardList, PlayCircle } from "lucide-react";
import type { OutlineModule } from "@/lib/learning";
import { moduleProgress } from "@/lib/learning";
import { cn } from "@/lib/utils";

export type ActivityStatus = { passedQuizIds: Set<string>; submissionStatus: Map<string, string> };

function activityState(kind: "quiz" | "PRACTICAL" | "FINAL_PROJECT", id: string, status?: ActivityStatus) {
  if (!status) return { done: false, note: "" };
  if (kind === "quiz") return status.passedQuizIds.has(id) ? { done: true, note: "Passed" } : { done: false, note: "" };
  const submission = status.submissionStatus.get(id);
  if (!submission) return { done: false, note: "" };
  if (submission === "APPROVED") return { done: true, note: "Approved" };
  if (submission === "CHANGES_REQUESTED") return { done: false, note: "Changes requested" };
  return kind === "FINAL_PROJECT" ? { done: false, note: "Waiting for review" } : { done: true, note: "Submitted" };
}

/** Weeks, lessons, quizzes and assignments with completion marks. Used on the course page and beside lessons. */
export function CourseOutline({ outline, completed, currentLessonId, compact = false, status }: { outline: OutlineModule[]; completed: Set<string>; currentLessonId?: string; compact?: boolean; status?: ActivityStatus }) {
  const rowClass = cn("flex min-h-11 items-start gap-3 rounded-lg px-2 py-2 text-[0.95rem] hover:bg-sand");
  return <ol className={cn("grid", compact ? "gap-5" : "gap-6")}>
    {outline.map((module) => {
      const progress = moduleProgress(module, completed);
      const activities = [
        ...module.quizzes.map((quiz) => ({ key: quiz.id, href: `/learn/quizzes/${quiz.slug}`, title: quiz.title, icon: ClipboardCheck, label: "Quiz", ...activityState("quiz", quiz.id, status) })),
        ...module.assignments.map((assignment) => ({ key: assignment.id, href: `/learn/assignments/${assignment.slug}`, title: assignment.title, icon: assignment.kind === "FINAL_PROJECT" ? Award : ClipboardList, label: assignment.kind === "FINAL_PROJECT" ? "Final project" : "Assignment", ...activityState(assignment.kind, assignment.id, status) })),
      ];
      return <li key={module.id} className={cn(!compact && "card p-5 sm:p-6")}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            {module.weekNumber && <p className="eyebrow">Week {module.weekNumber}</p>}
            <h3 className={cn("font-display font-semibold", compact ? "text-base" : "text-xl")}>{module.title}</h3>
          </div>
          <p className="text-xs font-semibold text-muted">{progress.done}/{progress.total} lessons</p>
        </div>
        {!compact && module.summary && <p className="mt-2 text-sm text-muted">{module.summary}</p>}
        {module.lessons.length === 0 ? <p className="mt-3 text-sm text-subtle">Lessons for this week are coming soon.</p> : <ul className={cn("grid", compact ? "mt-2 gap-0.5" : "mt-4 gap-1")}>
          {module.lessons.map((lesson) => {
            const done = completed.has(lesson.id);
            const current = lesson.id === currentLessonId;
            const Icon = done ? CheckCircle2 : current ? PlayCircle : Circle;
            return <li key={lesson.id}>
              <Link href={`/learn/${lesson.slug}`} aria-current={current ? "page" : undefined} className={cn(rowClass, current && "bg-accent-soft/60 font-semibold")}>
                <Icon aria-hidden className={cn("mt-0.5 size-5 shrink-0", done ? "text-success" : current ? "text-accent" : "text-line-strong")} />
                <span className="grid"><span>{lesson.title}</span>{!compact && <span className="text-xs text-subtle">{lesson.estimatedMinutes} min{done ? " · Completed" : ""}</span>}</span>
                <span className="sr-only">{done ? "(completed)" : "(not completed)"}</span>
              </Link>
            </li>;
          })}
        </ul>}
        {activities.length > 0 && <ul className={cn("grid border-t border-line", compact ? "mt-2 gap-0.5 pt-2" : "mt-3 gap-1 pt-3")}>
          {activities.map(({ key, href, title, icon: Icon, label, done, note }) => <li key={key}>
            <Link href={href} className={rowClass}>
              {done ? <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-success" /> : <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />}
              <span className="grid"><span>{title}</span>{!compact && <span className="text-xs text-subtle">{label}{note ? ` · ${note}` : ""}</span>}</span>
              <span className="sr-only">{done ? "(done)" : "(not done)"}</span>
            </Link>
          </li>)}
        </ul>}
        {!compact && module.outcome && <p className="mt-4 border-t border-line pt-3 text-sm text-body"><span className="font-semibold text-ink">Outcome: </span>{module.outcome}</p>}
      </li>;
    })}
  </ol>;
}
