import type { Metadata } from "next";
import { changePasswordAction } from "@/app/actions/auth";
import { PasswordForm } from "@/components/auth/password-form";
import { ProfileForm } from "@/components/auth/profile-form";
import { PageHeader } from "@/components/ui/page-header";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const record = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  return <div className="mx-auto grid max-w-3xl gap-8">
    <PageHeader eyebrow="Account" title="Your account" />
    <section className="card grid gap-5 p-6"><h2 className="font-display text-xl font-semibold">Profile</h2><ProfileForm name={user.name} email={user.email} /></section>
    <section className="card grid gap-5 p-6">
      <h2 className="font-display text-xl font-semibold">Password</h2>
      {record.passwordHash
        ? <PasswordForm action={changePasswordAction} requireCurrent successHref="/login" />
        : <p className="text-muted">You sign in with Google. To also sign in with a password, use <a className="link" href="/forgot-password">reset password</a> to set one.</p>}
    </section>
    <section className="lg:hidden"><SignOutButton className="card" /></section>
  </div>;
}
