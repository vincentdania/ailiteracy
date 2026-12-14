import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { reinstateUserAction, setUserRoleAction, suspendUserAction } from "@/app/actions/admin/users";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { SelectField, TextAreaField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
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
