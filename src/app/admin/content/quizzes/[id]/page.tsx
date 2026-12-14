import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteQuestionAction, saveQuestionAction, saveQuizAction } from "@/app/actions/admin/content";
import { ActionForm } from "@/components/admin/action-form";
import { Alert } from "@/components/ui/alert";
import { CheckboxField, TextAreaField, TextField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";

export const metadata: Metadata = { title: "Edit quiz" };

const ROWS = 5;

function QuestionForm({ quizId, question, index }: { quizId: string; question?: { id: string; prompt: string; explanation: string; options: { id: string; text: string; isCorrect: boolean }[] }; index: number }) {
  const rows = Array.from({ length: ROWS }, (_, row) => question?.options[row]);
  const name = question ? `Question ${index}` : "New question";
  return <ActionForm action={saveQuestionAction} submitLabel={question ? "Save question" : "Add question"} pendingText="Saving…" variant={question ? "secondary" : "primary"}>
    <input type="hidden" name="quizId" value={quizId} />
    {question && <input type="hidden" name="questionId" value={question.id} />}
    <TextAreaField label={name} name="prompt" rows={2} required minLength={5} maxLength={600} defaultValue={question?.prompt} />
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-semibold">Options (select the correct one; leave unused rows empty)</legend>
      {rows.map((option, row) => <div key={row} className="flex items-center gap-3">
        <input type="radio" name="correct" value={row} defaultChecked={option?.isCorrect ?? (!question && row === 0)} aria-label={`Option ${row + 1} is correct`} className="size-4 shrink-0 accent-[#10294f]" />
        {option && <input type="hidden" name={`optionId_${row}`} value={option.id} />}
        <input name={`option_${row}`} defaultValue={option?.text ?? ""} maxLength={300} aria-label={`${name}, option ${row + 1}`} className="h-10 flex-1 rounded-lg border border-line-strong bg-surface px-3 text-sm" />
      </div>)}
    </fieldset>
    <TextAreaField label="Explanation shown after the quiz (optional)" name="explanation" rows={2} maxLength={1000} defaultValue={question?.explanation} />
  </ActionForm>;
}

export default async function EditQuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePermission("content.manage", `/admin/content/quizzes/${id}`);
  const quiz = await db.quiz.findUnique({ where: { id: id.slice(0, 40) }, include: { questions: { orderBy: { position: "asc" }, include: { options: { orderBy: { position: "asc" } } } }, _count: { select: { attempts: true } } } });
  if (!quiz) notFound();
  return <div className="grid max-w-3xl gap-6">
    <Link href="/admin/content" className="text-sm font-semibold text-muted hover:text-ink">← Course content</Link>
    <PageHeader title={quiz.title} description={`${quiz.questions.length} questions · ${quiz._count.attempts} attempts so far`} />
    {quiz._count.attempts > 0 && <Alert tone="warning" title="Students have already taken this quiz">Past scores don&apos;t change when you edit. Fixing a typo is fine; changing which answer is correct only affects new attempts.</Alert>}
    <section className="card p-5 sm:p-6" aria-label="Quiz settings">
      <ActionForm action={saveQuizAction} submitLabel="Save settings" pendingText="Saving…">
        <input type="hidden" name="id" value={quiz.id} />
        <TextField label="Title" name="title" required maxLength={160} defaultValue={quiz.title} />
        <TextAreaField label="Introduction" name="description" rows={2} maxLength={1000} defaultValue={quiz.description} />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Pass mark (%)" name="passPercent" type="number" min={1} max={100} required defaultValue={quiz.passPercent} />
          <TextField label="Attempts allowed" name="maxAttempts" type="number" min={1} max={20} defaultValue={quiz.maxAttempts ?? ""} hint="Leave empty for unlimited. Extra attempts for one student are given on their admin page." />
        </div>
        <div className="flex flex-wrap gap-6"><CheckboxField label="Visible to students" name="isPublished" defaultChecked={quiz.isPublished} /><CheckboxField label="Required for the certificate" name="isRequired" defaultChecked={quiz.isRequired} /></div>
      </ActionForm>
    </section>
    {quiz.questions.map((question, index) => <section key={question.id} className="card grid gap-3 p-5 sm:p-6" aria-label={`Question ${index + 1}`}>
      <QuestionForm quizId={quiz.id} question={question} index={index + 1} />
      <form action={deleteQuestionAction} className="justify-self-end"><input type="hidden" name="questionId" value={question.id} /><button type="submit" className="inline-flex items-center gap-1 text-sm text-danger hover:underline"><Trash2 aria-hidden className="size-4" />Delete question {index + 1}</button></form>
    </section>)}
    <section className="card grid gap-3 border-dashed p-5 sm:p-6" aria-label="Add a question"><QuestionForm quizId={quiz.id} index={quiz.questions.length + 1} /></section>
  </div>;
}
