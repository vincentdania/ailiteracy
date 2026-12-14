"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { gradeQuiz, type QuizAnswers } from "@/lib/assessments";
import { maybeIssueCertificate } from "@/lib/certificates";
import { db } from "@/lib/db";
import { sendTemplatedEmail } from "@/lib/email/send";
import { requireUser } from "@/lib/guards";
import { hasCourseAccess } from "@/lib/learning";
import { enforceRateLimit } from "@/lib/redis";
import { MAX_SUBMISSION_BYTES, storeUpload, UploadError } from "@/lib/uploads";
import { siteUrl } from "@/lib/utils";

const idSchema = z.string().min(1).max(40);

export async function submitQuizAction(formData: FormData) {
  const quizId = idSchema.parse(formData.get("quizId"));
  const quiz = await db.quiz.findUnique({
    where: { id: quizId },
    include: { questions: { orderBy: { position: "asc" }, include: { options: { select: { id: true, isCorrect: true } } } } },
  });
  if (!quiz?.isPublished) redirect("/learn");
  const user = await requireUser(`/learn/quizzes/${quiz.slug}`);
  if (!(await hasCourseAccess(user, quiz.courseId))) redirect("/checkout");
  const back = (message: string) => redirect(`/learn/quizzes/${quiz.slug}?error=${encodeURIComponent(message)}`);

  const limit = await enforceRateLimit(`quiz:${user.id}`, 20, 10 * 60);
  if (!limit.allowed) back("Too many attempts in a short time. Please wait a few minutes.");

  const answers: QuizAnswers = {};
  for (const question of quiz.questions) {
    const value = formData.get(`q_${question.id}`);
    if (typeof value === "string" && value.length <= 40) answers[question.id] = value;
  }
  if (Object.keys(answers).length < quiz.questions.length) back("Please answer every question before submitting.");
  const graded = gradeQuiz(quiz.questions, answers, quiz.passPercent);

  // Serialise attempts per student and quiz so double-clicks cannot exceed the attempt limit.
  const attempt = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`quiz:${quiz.id}:${user.id}`}))`;
    const [used, passedBefore, grant] = await Promise.all([
      tx.quizAttempt.count({ where: { quizId: quiz.id, userId: user.id } }),
      tx.quizAttempt.count({ where: { quizId: quiz.id, userId: user.id, passed: true } }),
      tx.quizRetakeGrant.findUnique({ where: { quizId_userId: { quizId: quiz.id, userId: user.id } }, select: { extraAttempts: true } }),
    ]);
    if (passedBefore > 0) return null;
    if (quiz.maxAttempts !== null && used >= quiz.maxAttempts + (grant?.extraAttempts ?? 0)) return null;
    return tx.quizAttempt.create({
      data: {
        quizId: quiz.id, userId: user.id,
        answers: Object.fromEntries(graded.results.map((result) => [result.questionId, result.chosenOptionId])),
        correctCount: graded.correctCount, totalCount: graded.totalCount, scorePercent: graded.scorePercent, passed: graded.passed,
      },
    });
  });
  if (!attempt) back("You have no attempts left for this quiz.");

  if (attempt!.passed) await maybeIssueCertificate(user.id, quiz.courseId);
  revalidatePath("/learn");
  revalidatePath("/dashboard");
  redirect(`/learn/quizzes/${quiz.slug}?attempt=${attempt!.id}`);
}

const linkSchema = z.string().trim().url().max(500).refine((value) => /^https?:\/\//i.test(value), "Links must start with http:// or https://");

export async function submitAssignmentAction(formData: FormData) {
  const assignmentId = idSchema.parse(formData.get("assignmentId"));
  const assignment = await db.assignment.findUnique({ where: { id: assignmentId }, include: { course: { select: { title: true } } } });
  if (!assignment?.isPublished) redirect("/learn");
  const user = await requireUser(`/learn/assignments/${assignment.slug}`);
  if (!(await hasCourseAccess(user, assignment.courseId))) redirect("/checkout");
  const back = (message: string) => redirect(`/learn/assignments/${assignment.slug}?error=${encodeURIComponent(message)}#submit`);

  const limit = await enforceRateLimit(`submission:${user.id}`, 10, 10 * 60);
  if (!limit.allowed) back("Too many submissions in a short time. Please wait a few minutes.");

  const latest = await db.submission.findFirst({ where: { assignmentId: assignment.id, userId: user.id }, orderBy: { createdAt: "desc" }, select: { status: true } });
  if (latest?.status === "APPROVED") back("This has already been approved. There is nothing more to submit.");

  const text = assignment.allowText ? String(formData.get("text") ?? "").trim().slice(0, 20_000) : "";
  const rawLinks = assignment.allowLinks ? String(formData.get("links") ?? "").split(/\s+/).map((link) => link.trim()).filter(Boolean) : [];
  if (rawLinks.length > 5) back("Add at most five links.");
  const links: string[] = [];
  for (const link of rawLinks) {
    const parsed = linkSchema.safeParse(link);
    if (!parsed.success) back(`"${link.slice(0, 80)}" is not a valid web link. Links must start with https://`);
    links.push(parsed.data!);
  }
  const files = assignment.allowFiles ? formData.getAll("files").filter((value): value is File => value instanceof File && value.size > 0) : [];
  if (files.length > assignment.maxFiles) back(`Attach at most ${assignment.maxFiles} files.`);
  if (files.reduce((total, file) => total + file.size, 0) > MAX_SUBMISSION_BYTES) back("Your files add up to more than 40 MB. Please compress or remove some.");
  if (!text && links.length === 0 && files.length === 0) back("Add some text, a link or a file before submitting.");

  const stored = [];
  try {
    for (const file of files) stored.push(await storeUpload(file, { ownerId: user.id, purpose: "SUBMISSION" }));
  } catch (error) {
    if (error instanceof UploadError) back(error.message);
    throw error;
  }

  const submission = await db.submission.create({
    data: { assignmentId: assignment.id, userId: user.id, text, links, files: { create: stored.map((file) => ({ fileId: file.id })) } },
  });
  await sendTemplatedEmail({
    template: "submission_received", to: user.email, userId: user.id, dedupeKey: `submission_received:${submission.id}`,
    variables: { name: user.name.split(" ")[0] ?? user.name, assignmentTitle: assignment.title, submissionUrl: siteUrl(`/learn/assignments/${assignment.slug}`) },
  });
  if (assignment.kind === "PRACTICAL") await maybeIssueCertificate(user.id, assignment.courseId);
  revalidatePath("/learn");
  revalidatePath("/dashboard");
  redirect(`/learn/assignments/${assignment.slug}?submitted=1`);
}
