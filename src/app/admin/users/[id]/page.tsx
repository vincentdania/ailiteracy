import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { grantEnrollmentAction, revokeEnrollmentAction } from "@/app/actions/admin/commerce";
import { grantQuizRetakeAction, reinstateUserAction, setUserRoleAction, suspendUserAction } from "@/app/actions/admin/users";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { latestSubmissions, quizStatus } from "@/lib/assessments";
import { certificateRequirements } from "@/lib/certificates";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { can } from "@/lib/permissions";
import { formatDateTimeWat } from "@/lib/time";

export const metadata: Metadata = { title: "Person" };

export default async function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requirePermission("students.view", `/admin/users/${id}`);
  const user = await db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true, emailVerified: true, suspendedAt: true, suspendedReason: true, createdAt: true, lastLoginAt: true, passwordHash: true } });
  if (!user) notFound();
  const isSelf = viewer.id === user.id;
  const course = await getFlagshipCourse();
  const learning = course ? await (async () => {
    const [enrollment, quizzes, assignments, submissions, requirements, certificate] = await Promise.all([
      db.enrollment.findUnique({ where: { userId_courseId: { userId: user.id, courseId: course.id } } }),
      db.quiz.findMany({ where: { courseId: course.id, isPublished: true }, orderBy: [{ module: { position: "asc" } }, { position: "asc" }], select: { id: true, title: true, maxAttempts: true } }),
      db.assignment.findMany({ where: { courseId: course.id, isPublished: true }, orderBy: [{ kind: "asc" }, { module: { position: "asc" } }], select: { id: true, title: true } }),
      latestSubmissions(user.id, course.id),
      certificateRequirements(user.id, course.id),
      db.certificate.findUnique({ where: { userId_courseId: { userId: user.id, courseId: course.id } }, select: { publicId: true, revokedAt: true, issuedAt: true } }),
    ]);
    const quizRows = await Promise.all(quizzes.map(async (quiz) => ({ quiz, status: await quizStatus(user.id, quiz) })));
    return { enrollment, quizRows, assignments, submissions, requirements, certificate };
  })() : null;
  const facts = [
    ["Email", user.email],
    ["Email confirmed", user.emailVerified ? formatDateTimeWat(user.emailVerified) : "Not yet"],
    ["Sign-in method", user.passwordHash ? "Email and password" : "Google"],
    ["Joined", formatDateTimeWat(user.createdAt)],
    ["Last sign-in", user.lastLoginAt ? formatDateTimeWat(user.lastLoginAt) : "Never"],
  ];
  return <div className="grid max-w-4xl gap-6">
    <Link href="/admin/users" className="text-sm font-semibold text-muted hover:text-ink">← All people</Link>
    <PageHeader title={user.name} description={<span className="flex flex-wrap gap-2"><Badge tone={user.role === "STUDENT" ? "neutral" : "accent"}>{user.role.toLowerCase()}</Badge>{user.suspendedAt && <Badge tone="danger">Suspended</Badge>}</span>} />
    <section className="card p-5"><dl className="grid gap-3 sm:grid-cols-2">{facts.map(([label, value]) => <div key={label}><dt className="text-xs text-muted">{label}</dt><dd className="font-semibold break-words">{value}</dd></div>)}</dl></section>
    {learning && <section className="card grid gap-4 p-5" aria-labelledby="learning">
      <h2 id="learning" className="font-semibold">Course progress</h2>
      <p className="text-sm text-muted">Enrolment: {learning.enrollment ? `${learning.enrollment.status.toLowerCase()} since ${formatDateTimeWat(learning.enrollment.createdAt)}` : "not enrolled"}. Lessons: {learning.requirements.lessons.done} of {learning.requirements.lessons.total}. Certificate: {learning.certificate ? `${learning.certificate.publicId}${learning.certificate.revokedAt ? " (revoked)" : ""}` : learning.requirements.eligible ? "eligible" : "not yet"}.</p>
      <div className="grid gap-2"><h3 className="text-sm font-semibold">Quizzes</h3>
        <ul className="grid gap-2 text-sm">{learning.quizRows.map(({ quiz, status }) => <li key={quiz.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
          <span>{quiz.title}</span>
          <span className="flex items-center gap-2 text-muted">{status.passed ? <Badge tone="success">Passed</Badge> : status.used ? <Badge tone="warning">Not passed</Badge> : <Badge>Not started</Badge>}{status.best !== null && `best ${status.best}%`} · {status.used} of {status.allowed ?? "∞"} attempts</span>
        </li>)}</ul>
      </div>
      <div className="grid gap-2"><h3 className="text-sm font-semibold">Assignments</h3>
        <ul className="grid gap-2 text-sm">{learning.assignments.map((assignment) => { const latest = learning.submissions.get(assignment.id); return <li key={assignment.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
          <span>{assignment.title}</span>
          {latest ? <Link className="link" href={`/admin/submissions/${latest.id}`}>{latest.status.toLowerCase().replaceAll("_", " ")}</Link> : <span className="text-muted">Not submitted</span>}
        </li>; })}</ul>
      </div>
      {can(viewer.role, "students.manage") && learning.quizRows.length > 0 && <ActionForm action={grantQuizRetakeAction} submitLabel="Give extra attempts" pendingText="Saving…" variant="secondary">
        <p className="text-sm text-muted">Give this student more attempts on a quiz, for example after a technical problem. It is recorded in the audit log.</p>
        <input type="hidden" name="userId" value={user.id} />
        <div className="flex flex-wrap gap-3">
          <SelectField label="Quiz" name="quizId" className="max-w-xs">{learning.quizRows.map(({ quiz }) => <option key={quiz.id} value={quiz.id}>{quiz.title}</option>)}</SelectField>
          <TextField label="Extra attempts" name="extraAttempts" type="number" min={1} max={5} defaultValue={1} required className="w-32" />
        </div>
      </ActionForm>}
    </section>}
    {course && can(viewer.role, "students.manage") && <section className="card grid gap-3 p-5" aria-labelledby="access">
      <h2 id="access" className="font-semibold">Course access</h2>
      {learning?.enrollment?.status === "ACTIVE"
        ? <ActionForm action={revokeEnrollmentAction} submitLabel="Remove access" pendingText="Saving…" variant="danger">
          <p className="text-sm text-muted">Active since {formatDateTimeWat(learning.enrollment.activatedAt)}{learning.enrollment.orderId ? " (paid through Paystack)" : learning.enrollment.grantedById ? " (given by staff)" : ""}. Remove access after a refund, for example. Progress and payment records are kept.</p>
          <input type="hidden" name="userId" value={user.id} />
          <TextField label="Why? (kept in the audit log)" name="reason" required minLength={3} maxLength={300} className="max-w-xl" />
        </ActionForm>
        : <ActionForm action={grantEnrollmentAction} submitLabel="Give access" pendingText="Saving…">
          <p className="text-sm text-muted">Gives lifetime access without a Paystack payment, for example a scholarship or a payment you confirmed another way. Use the payment page instead when Paystack has the payment.</p>
          <input type="hidden" name="userId" value={user.id} />
          <TextField label="Why? (kept in the audit log)" name="reason" required minLength={3} maxLength={300} className="max-w-xl" />
          <CheckboxField label="Send the welcome email and Telegram invitation" name="notify" defaultChecked />
        </ActionForm>}
    </section>}
    {can(viewer.role, "users.manageRoles") && !isSelf && <section className="card grid gap-3 p-5">
      <h2 className="font-semibold">Role</h2>
      <p className="text-sm text-muted">Instructors can review work, run live classes and answer feedback. Admins can do everything, including payments and settings.</p>
      <ActionForm action={setUserRoleAction} submitLabel="Change role" pendingText="Saving…" variant="secondary">
        <input type="hidden" name="userId" value={user.id} />
        <SelectField label="Role" name="role" defaultValue={user.role} className="max-w-xs"><option value="STUDENT">Student</option><option value="INSTRUCTOR">Instructor</option><option value="ADMIN">Admin</option></SelectField>
      </ActionForm>
    </section>}
    {can(viewer.role, "students.manage") && !isSelf && <section className="card grid gap-3 p-5">
      <h2 className="font-semibold">Account access</h2>
      {user.suspendedAt ? <>
        <p className="text-sm text-muted">Suspended {formatDateTimeWat(user.suspendedAt)}. Reason: {user.suspendedReason}</p>
        <ActionForm action={reinstateUserAction} submitLabel="Reinstate account" pendingText="Reinstating…"><input type="hidden" name="userId" value={user.id} /></ActionForm>
      </> : <ActionForm action={suspendUserAction} submitLabel="Suspend account" pendingText="Suspending…" variant="danger">
        <p className="text-sm text-muted">A suspended person is signed out at once and cannot sign in. Their records are kept.</p>
        <input type="hidden" name="userId" value={user.id} />
        <TextAreaField label="Reason (kept in the audit log)" name="reason" required minLength={3} maxLength={500} className="max-w-xl" />
      </ActionForm>}
    </section>}
  </div>;
}
