import type { Metadata } from "next";
import Link from "next/link";
import { Archive, ArrowRight, Award, BookOpen, CalendarDays, CheckCircle2, MessagesSquare } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress-bar";
import { certificateRequirements } from "@/lib/certificates";
import { getFlagshipCourse } from "@/lib/course";
import { liveClassPhase, nextLiveClass, PLATFORM_LABEL } from "@/lib/live-classes";
import { formatDateTimeWat } from "@/lib/time";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { getCompletedLessonIds, getCourseOutline, moduleProgress, progressSummary, resumeLesson } from "@/lib/learning";
import { formatNaira } from "@/lib/money";
import { quoteCourse } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  const course = await getFlagshipCourse();
  const firstName = user.name.split(" ")[0];
  if (!course) return <div className="mx-auto max-w-5xl"><EmptyState icon={BookOpen} title="The course is being prepared">Check back soon.</EmptyState></div>;

  const [enrollment, outline, settings] = await Promise.all([
    db.enrollment.findUnique({ where: { userId_courseId: { userId: user.id, courseId: course.id } } }),
    getCourseOutline(course.id),
    getSettings(["community.telegramUrl", "community.message"] as const),
  ]);
  const telegramUrl = settings["community.telegramUrl"];

  if (enrollment?.status !== "ACTIVE") {
    const [quote, lastOrder] = await Promise.all([
      quoteCourse(course),
      db.order.findFirst({ where: { userId: user.id, courseId: course.id }, orderBy: { createdAt: "desc" } }),
    ]);
    return <div className="mx-auto grid max-w-5xl gap-8">
      <header className="grid gap-2"><p className="eyebrow">Dashboard</p><h1 className="display text-[2rem] sm:text-[2.5rem]">Welcome, {firstName}</h1></header>
      {lastOrder?.status === "PENDING" && <Alert tone="info" title="We're waiting for Paystack to confirm a payment">If you have paid, this page will update shortly. <Link className="link" href={`/checkout/complete?reference=${encodeURIComponent(lastOrder.reference)}`}>Check payment status</Link></Alert>}
      {(lastOrder?.status === "FAILED" || lastOrder?.status === "ABANDONED") && <Alert tone="warning" title="Your last payment didn't complete">You were not charged for it. You can try again below.</Alert>}
      <section className="card grid gap-5 p-6 sm:p-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
        <div className="grid gap-3">
          <Badge tone="warning" className="w-fit">Not enrolled yet</Badge>
          <h2 className="display text-2xl sm:text-3xl">{course.title}</h2>
          <p className="text-body">{course.tagline} Pay once and every lesson, live class and recording opens immediately.</p>
        </div>
        <div className="grid gap-3 rounded-xl bg-sand p-5">
          <p className="text-sm text-muted">One-time payment</p>
          <p className="font-display text-3xl font-bold">{formatNaira(quote.amountKobo)}{quote.discountKobo > 0 && <span className="ml-2 align-middle text-base font-normal text-muted line-through">{formatNaira(quote.listPriceKobo)}</span>}</p>
          <Link href="/checkout" className={buttonClasses({ size: "lg" })}>{lastOrder && lastOrder.status !== "SUCCESS" ? "Try payment again" : "Enrol now"}</Link>
        </div>
      </section>
      <section className="grid gap-4" aria-labelledby="pathway">
        <h2 id="pathway" className="font-display text-xl font-semibold">What you&apos;ll learn</h2>
        <ol className="grid gap-3 sm:grid-cols-2">{outline.map((module) => <li key={module.id} className="card p-5"><p className="eyebrow">Week {module.weekNumber}</p><p className="mt-1 font-semibold">{module.title}</p><p className="mt-2 text-sm text-muted">{module.outcome}</p></li>)}</ol>
      </section>
    </div>;
  }

  const [completed, requirements, certificate, upcomingClass] = await Promise.all([
    getCompletedLessonIds(user.id, course.id),
    certificateRequirements(user.id, course.id),
    db.certificate.findUnique({ where: { userId_courseId: { userId: user.id, courseId: course.id } }, select: { publicId: true, revokedAt: true } }),
    nextLiveClass(course.id),
  ]);
  const requirementsDone = requirements.items.filter((item) => item.done).length;
  const progress = progressSummary(outline, completed);
  const next = resumeLesson(outline, completed, enrollment.lastLessonId);
  const finished = progress.total > 0 && progress.done === progress.total;

  return <div className="mx-auto grid max-w-5xl gap-8">
    <header className="grid gap-2"><p className="eyebrow">Dashboard</p><h1 className="display text-[2rem] sm:text-[2.5rem]">Welcome back, {firstName}</h1><p className="text-muted">{course.title}</p></header>

    <section className="card grid gap-5 p-6 sm:p-8" aria-labelledby="continue">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="grid gap-1">
          <h2 id="continue" className="text-sm font-semibold text-muted">{finished ? "All lessons complete" : progress.done ? "Pick up where you left off" : "Start here"}</h2>
          <p className="font-display text-2xl font-semibold">{next ? next.title : finished ? "Well done. Every lesson is complete." : "Lessons are being added"}</p>
          {next && <p className="text-sm text-muted">Week {next.module.weekNumber}: {next.module.title} · {next.estimatedMinutes} min</p>}
        </div>
        {next && <Link href={`/learn/${next.slug}`} className={buttonClasses({ size: "lg" })}>{progress.done ? "Continue learning" : "Start learning"}<ArrowRight aria-hidden className="size-4" /></Link>}
      </div>
      <ProgressBar value={progress.percent} label={`${progress.done} of ${progress.total} lessons complete`} showValue />
    </section>

    <section className="card flex flex-wrap items-center justify-between gap-4 p-6" aria-labelledby="next-class">
      <div className="flex max-w-xl gap-4"><CalendarDays aria-hidden className="mt-1 size-6 shrink-0 text-accent" /><div className="grid gap-1">
        <h2 id="next-class" className="text-sm font-semibold text-muted">Next live class</h2>
        {upcomingClass ? <><p className="font-display text-xl font-semibold">{upcomingClass.title}</p><p className="text-sm text-body">{formatDateTimeWat(upcomingClass.startsAt)} on {PLATFORM_LABEL[upcomingClass.platform]}</p></>
          : <p className="text-body">No class is scheduled yet. Suggest a topic you&apos;d like covered.</p>}
      </div></div>
      {upcomingClass ? <Link href={`/live/${upcomingClass.id}`} className={buttonClasses({ variant: liveClassPhase(upcomingClass) === "joinable" ? "primary" : "secondary" })}>{liveClassPhase(upcomingClass) === "joinable" ? "Join now" : "Class details"}</Link>
        : <Link href="/community" className={buttonClasses({ variant: "secondary" })}>Suggest a topic</Link>}
    </section>

    <section aria-labelledby="pathway" className="grid gap-4">
      <div className="flex items-baseline justify-between"><h2 id="pathway" className="font-display text-xl font-semibold">Your four-week pathway</h2><Link href="/learn" className="link text-sm">See all lessons</Link></div>
      <p className="-mt-2 text-sm text-muted">A recommended pace. Everything is open, so move faster or slower as you like.</p>
      <ol className="grid gap-3 sm:grid-cols-2">
        {outline.map((module) => {
          const weekProgress = moduleProgress(module, completed);
          const weekDone = weekProgress.total > 0 && weekProgress.done === weekProgress.total;
          return <li key={module.id}><Link href="/learn" className={cn("card grid h-full gap-3 p-5 transition-colors hover:border-ink", weekDone && "border-[#b9dcc8]")}>
            <div className="flex items-center justify-between"><p className="eyebrow">Week {module.weekNumber}</p>{weekDone && <CheckCircle2 aria-label="Week complete" className="size-5 text-success" />}</div>
            <p className="font-semibold">{module.title}</p>
            <ProgressBar value={weekProgress.percent} label={`Week ${module.weekNumber}: ${weekProgress.done} of ${weekProgress.total} lessons`} />
            <p className="text-xs text-muted">{weekProgress.done} of {weekProgress.total} lessons</p>
          </Link></li>;
        })}
      </ol>
    </section>

    <div className="grid gap-4 sm:grid-cols-2">
      <section className="card grid content-start gap-3 p-6" aria-labelledby="certificate">
        <div className="flex items-center gap-3"><Award aria-hidden className="size-6 text-accent" /><h2 id="certificate" className="font-semibold">Certificate</h2></div>
        {certificate && !certificate.revokedAt
          ? <><p className="text-sm text-body">Your certificate is ready. Its ID is <span className="font-mono">{certificate.publicId}</span>.</p><Link href="/certificate" className={buttonClasses({ variant: "secondary", className: "w-fit" })}>View and download</Link></>
          : <><p className="text-sm text-muted">{requirementsDone} of {requirements.items.length} requirements met. Finish lessons, pass the weekly quizzes, submit the assignments and get your final project approved.</p>
            <ProgressBar value={requirements.items.length ? Math.round((requirementsDone / requirements.items.length) * 100) : 0} label={`${requirementsDone} of ${requirements.items.length} certificate requirements met`} />
            <Link href="/certificate" className="link w-fit text-sm">See what&apos;s left</Link></>}
      </section>
      <section className="card grid content-start gap-3 p-6" aria-labelledby="starter-kit">
        <div className="flex items-center gap-3"><Archive aria-hidden className="size-6 text-accent" /><h2 id="starter-kit" className="font-semibold">Personal AI Agent Starter Kit</h2></div>
        <p className="text-sm text-muted">Tested SKILL.md templates, deployment guides and eight starter skills, ready to copy into Hermes. Plus a cheat sheet of prompts for getting Claude&apos;s help to install, configure and update your agent.</p>
        <div className="flex flex-wrap gap-3">
          <a href="/api/starter-kit" download className={buttonClasses({ variant: "secondary", className: "w-fit" })}>Download the kit (ZIP)</a>
          <a href="/api/downloads/claude-cheat-sheet" download className={buttonClasses({ variant: "secondary", className: "w-fit" })}>Claude prompts cheat sheet (PDF)</a>
        </div>
      </section>
    </div>

    {telegramUrl && <section className="card flex flex-wrap items-center justify-between gap-4 p-6" aria-labelledby="community">
      <div className="flex max-w-xl gap-4"><MessagesSquare aria-hidden className="mt-1 size-6 shrink-0 text-accent" /><div><h2 id="community" className="font-semibold">Student community on Telegram</h2><p className="text-sm text-muted">{settings["community.message"]}</p></div></div>
      <a href={telegramUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "secondary" })}>Open Telegram</a>
    </section>}
  </div>;
}
