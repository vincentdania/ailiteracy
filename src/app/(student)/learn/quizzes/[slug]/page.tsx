import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { submitQuizAction } from "@/app/actions/assessments";
import { LessonContent } from "@/components/learning/lesson-content";
import { Alert } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { SubmitButton } from "@/components/ui/submit-button";
import { quizStatus } from "@/lib/assessments";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { hasCourseAccess } from "@/lib/learning";
import { getSetting } from "@/lib/settings";
import { formatDateTimeWat } from "@/lib/time";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ attempt?: string; error?: string }> };

export const metadata: Metadata = { title: "Quiz", robots: { index: false } };

export default async function QuizPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  const user = await requireUser(`/learn/quizzes/${slug}`);
  const course = await getFlagshipCourse();
  if (!course) notFound();
  const quiz = await db.quiz.findUnique({
    where: { courseId_slug: { courseId: course.id, slug } },
    include: { module: { select: { weekNumber: true } }, questions: { orderBy: { position: "asc" }, include: { options: { orderBy: { position: "asc" } } } } },
  });
  if (!quiz?.isPublished) notFound();
  if (!(await hasCourseAccess(user, course.id))) redirect("/checkout");

  const [status, supportEmail] = await Promise.all([quizStatus(user.id, quiz), getSetting("support.email")]);
  const shown = query.attempt ? await db.quizAttempt.findFirst({ where: { id: query.attempt.slice(0, 40), userId: user.id, quizId: quiz.id } }) : null;
  const chosen = (shown?.answers ?? {}) as Record<string, string | null>;
  // Reveal the right answers only once the quiz is passed or no attempts remain, so retakes still test understanding.
  const revealAnswers = status.passed || !status.canAttempt;

  return <div className="mx-auto grid max-w-3xl gap-8">
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-muted"><Link href="/learn" className="hover:text-ink">Course</Link><span aria-hidden>/</span><span>{quiz.module?.weekNumber ? `Week ${quiz.module.weekNumber}` : "Quiz"}</span></nav>
    <PageHeader eyebrow="Quiz" title={quiz.title} description={<>Pass mark {quiz.passPercent}% · {quiz.questions.length} questions · {status.allowed === null ? "Unlimited attempts" : `${status.used} of ${status.allowed} attempts used`}</>} />
    {quiz.description && <LessonContent markdown={quiz.description} />}
    {query.error && <Alert tone="danger" live>{query.error}</Alert>}

    {shown && <section className="grid gap-5" aria-labelledby="result">
      <Alert tone={shown.passed ? "success" : "warning"} title={shown.passed ? `Passed: ${shown.scorePercent}%` : `Not passed yet: ${shown.scorePercent}%`} live>
        You answered {shown.correctCount} of {shown.totalCount} correctly on {formatDateTimeWat(shown.createdAt)}.{!shown.passed && (status.canAttempt ? " Read the explanations, review the lessons, then try again." : "")}
      </Alert>
      <h2 id="result" className="font-display text-xl font-semibold">Your answers</h2>
      <ol className="grid gap-4">
        {quiz.questions.map((question, index) => {
          const pick = question.options.find((option) => option.id === chosen[question.id]);
          const right = Boolean(pick?.isCorrect);
          const correctOption = question.options.find((option) => option.isCorrect);
          return <li key={question.id} className="card grid gap-2 p-5">
            <p className="flex items-start gap-2 font-semibold">{right ? <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-success" /> : <XCircle aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />}<span>{index + 1}. {question.prompt}<span className="sr-only">{right ? " (correct)" : " (incorrect)"}</span></span></p>
            <p className="text-sm"><span className="text-muted">Your answer: </span>{pick?.text ?? "No answer"}</p>
            {!right && revealAnswers && correctOption && <p className="text-sm"><span className="text-muted">Correct answer: </span>{correctOption.text}</p>}
            {(right || revealAnswers) ? <p className="text-sm text-body">{question.explanation}</p> : <p className="text-sm text-body">Hint: {question.explanation.split(". ")[0]}.</p>}
          </li>;
        })}
      </ol>
    </section>}

    {status.passed ? <div className="flex flex-wrap gap-3">
      {!shown && <Alert tone="success" title={`You passed this quiz with ${status.best}%`} className="w-full" />}
      <Link href="/learn" className={buttonClasses()}>Back to the course</Link>
    </div> : status.canAttempt ? <form action={submitQuizAction} className="grid gap-5" aria-labelledby="attempt-heading">
      <input type="hidden" name="quizId" value={quiz.id} />
      <h2 id="attempt-heading" className="font-display text-xl font-semibold">{status.used ? "Try again" : "Answer the questions"}</h2>
      {status.remaining !== null && <p className="text-sm text-muted">{status.remaining} attempt{status.remaining === 1 ? "" : "s"} left.</p>}
      {quiz.questions.map((question, index) => <fieldset key={question.id} className="card grid gap-3 p-5">
        <legend className="mb-1 font-semibold">{index + 1}. {question.prompt}</legend>
        {question.options.map((option) => <label key={option.id} className={cn("flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-line px-3 py-2.5 hover:border-ink has-[:checked]:border-ink has-[:checked]:bg-sand")}>
          <input type="radio" name={`q_${question.id}`} value={option.id} required className="mt-1 size-4 accent-[#10294f]" />
          <span>{option.text}</span>
        </label>)}
      </fieldset>)}
      <div><SubmitButton size="lg" pendingText="Marking…">Submit answers</SubmitButton></div>
    </form> : <Alert tone="info" title="No attempts left">
      You have used all your attempts for this quiz. Review the lessons for this week, then email <a className="link" href={`mailto:${supportEmail}`}>{supportEmail}</a> or ask in the live class for another attempt.
    </Alert>}
  </div>;
}
