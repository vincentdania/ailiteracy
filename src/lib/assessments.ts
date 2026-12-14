import { db } from "@/lib/db";

/** Answers as submitted: { questionId: optionId }. */
export type QuizAnswers = Record<string, string>;

type GradableQuestion = { id: string; options: { id: string; isCorrect: boolean }[] };

/** Scores an attempt. Unanswered questions and options that are not part of the question count as wrong. */
export function gradeQuiz(questions: GradableQuestion[], answers: QuizAnswers, passPercent: number) {
  const results = questions.map((question) => {
    const chosen = answers[question.id];
    const option = question.options.find((candidate) => candidate.id === chosen);
    return { questionId: question.id, chosenOptionId: option ? option.id : null, correct: Boolean(option?.isCorrect) };
  });
  const correctCount = results.filter((result) => result.correct).length;
  const totalCount = questions.length;
  const scorePercent = totalCount ? Math.round((correctCount / totalCount) * 100) : 0;
  return { results, correctCount, totalCount, scorePercent, passed: totalCount > 0 && scorePercent >= passPercent };
}

/** Attempts used, attempts allowed (including admin-granted extras) and whether the quiz is passed. */
export async function quizStatus(userId: string, quiz: { id: string; maxAttempts: number | null }) {
  const [attempts, grant] = await Promise.all([
    db.quizAttempt.findMany({ where: { userId, quizId: quiz.id }, orderBy: { createdAt: "desc" }, select: { id: true, scorePercent: true, passed: true, correctCount: true, totalCount: true, createdAt: true } }),
    db.quizRetakeGrant.findUnique({ where: { quizId_userId: { quizId: quiz.id, userId } }, select: { extraAttempts: true } }),
  ]);
  const allowed = quiz.maxAttempts === null ? null : quiz.maxAttempts + (grant?.extraAttempts ?? 0);
  const passed = attempts.some((attempt) => attempt.passed);
  const best = attempts.reduce<number | null>((top, attempt) => (top === null || attempt.scorePercent > top ? attempt.scorePercent : top), null);
  const remaining = allowed === null ? null : Math.max(0, allowed - attempts.length);
  return { attempts, used: attempts.length, allowed, remaining, passed, best, canAttempt: !passed && (remaining === null || remaining > 0) };
}

export type QuizStatus = Awaited<ReturnType<typeof quizStatus>>;

/** The latest submission per assignment for one student. */
export async function latestSubmissions(userId: string, courseId: string) {
  const submissions = await db.submission.findMany({
    where: { userId, assignment: { courseId } },
    orderBy: { createdAt: "desc" },
    select: { id: true, assignmentId: true, status: true, createdAt: true, reviewedAt: true },
  });
  const latest = new Map<string, (typeof submissions)[number]>();
  for (const submission of submissions) if (!latest.has(submission.assignmentId)) latest.set(submission.assignmentId, submission);
  return latest;
}

/**
 * Weekly practical assignments count once submitted (unless the reviewer asked
 * for changes); the final project counts only when approved.
 */
export function assignmentRequirementMet(kind: "PRACTICAL" | "FINAL_PROJECT", status: "SUBMITTED" | "APPROVED" | "CHANGES_REQUESTED" | undefined) {
  if (!status) return false;
  return kind === "FINAL_PROJECT" ? status === "APPROVED" : status !== "CHANGES_REQUESTED";
}
