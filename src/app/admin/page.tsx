import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { nextLiveClass } from "@/lib/live-classes";
import { formatNaira } from "@/lib/money";
import { can } from "@/lib/permissions";
import { formatDateTimeWat } from "@/lib/time";

export default async function AdminOverviewPage() {
  const viewer = await requirePermission("admin.access");
  const course = await getFlagshipCourse();
  const since30 = new Date(Date.now() - 30 * 86_400_000);
  const since7 = new Date(Date.now() - 7 * 86_400_000);
  const seePayments = can(viewer.role, "payments.view");
  const [students, activeEnrolments, newEnrolments, revenue30, waitingReview, waitingFinal, openSuggestions, certificates, failedEmails, upcoming, recentEnrolments] = await Promise.all([
    db.user.count({ where: { role: "STUDENT" } }),
    db.enrollment.count({ where: { status: "ACTIVE" } }),
    db.enrollment.count({ where: { status: "ACTIVE", activatedAt: { gte: since30 } } }),
    seePayments ? db.order.aggregate({ where: { status: "SUCCESS", paidAt: { gte: since30 } }, _sum: { amountKobo: true } }) : null,
    db.submission.count({ where: { status: "SUBMITTED", assignment: { kind: "PRACTICAL" } } }),
    db.submission.count({ where: { status: "SUBMITTED", assignment: { kind: "FINAL_PROJECT" } } }),
    db.suggestion.count({ where: { status: "NEW", duplicateOfId: null } }),
    db.certificate.count({ where: { revokedAt: null } }),
    db.emailMessage.count({ where: { status: "FAILED", createdAt: { gte: since7 } } }),
    course ? nextLiveClass(course.id) : null,
    db.enrollment.findMany({ where: { status: "ACTIVE" }, orderBy: { activatedAt: "desc" }, take: 8, include: { user: { select: { id: true, name: true, email: true } } } }),
  ]);
  const todo = [
    waitingFinal > 0 && can(viewer.role, "submissions.review") && { href: "/admin/submissions?kind=FINAL_PROJECT", text: `${waitingFinal} final ${waitingFinal === 1 ? "project needs" : "projects need"} review. Certificates wait on these.` },
    waitingReview > 0 && can(viewer.role, "submissions.review") && { href: "/admin/submissions?kind=PRACTICAL", text: `${waitingReview} weekly ${waitingReview === 1 ? "assignment" : "assignments"} submitted (feedback optional).` },
    openSuggestions > 0 && can(viewer.role, "suggestions.manage") && { href: "/admin/suggestions", text: `${openSuggestions} new ${openSuggestions === 1 ? "suggestion" : "suggestions"} to look at.` },
    !upcoming && can(viewer.role, "liveClasses.manage") && { href: "/admin/live/new", text: "No live class is scheduled. Schedule the next one." },
    failedEmails > 0 && can(viewer.role, "settings.manage") && { href: "/admin/emails/log?status=FAILED", text: `${failedEmails} ${failedEmails === 1 ? "email" : "emails"} failed to send this week.` },
  ].filter((item): item is { href: string; text: string } => Boolean(item));
  return <div className="grid gap-8">
    <PageHeader eyebrow="Admin" title="Overview" />
    <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Students with access" value={activeEnrolments.toLocaleString("en-NG")} hint={`${newEnrolments} joined in the last 30 days · ${students.toLocaleString("en-NG")} accounts`} />
      {revenue30 && <Stat label="Paid in the last 30 days" value={formatNaira(revenue30._sum.amountKobo ?? 0)} hint={<Link className="link" href="/admin/payments">All payments</Link>} />}
      <Stat label="Certificates issued" value={certificates.toLocaleString("en-NG")} />
      <Stat label="Next live class" value={upcoming ? <span className="text-xl">{formatDateTimeWat(upcoming.startsAt)}</span> : "None"} hint={upcoming?.title} />
    </section>
    <section className="card grid gap-3 p-5" aria-labelledby="todo">
      <h2 id="todo" className="font-semibold">Needs attention</h2>
      {todo.length ? <ul className="grid gap-2">{todo.map((item) => <li key={item.href}><Link className="link" href={item.href}>{item.text}</Link></li>)}</ul> : <p className="text-sm text-muted">Nothing is waiting.</p>}
    </section>
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-4"><h2 className="font-semibold">Newest students</h2><Link className="link text-sm" href="/admin/users">All people</Link></div>
      <ul className="divide-y divide-line">
        {recentEnrolments.length === 0 && <li className="px-5 py-4 text-sm text-muted">No students yet.</li>}
        {recentEnrolments.map((enrolment) => <li key={enrolment.id}><Link href={`/admin/users/${enrolment.user.id}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 hover:bg-sand"><span><span className="font-semibold">{enrolment.user.name}</span> <span className="text-sm text-muted">{enrolment.user.email}</span></span><span className="text-xs text-subtle">{formatDateTimeWat(enrolment.activatedAt)}</span></Link></li>)}
      </ul>
    </section>
  </div>;
}
