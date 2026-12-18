import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Award, CheckCircle2, Circle, Download, ExternalLink } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { certificateRequirements, maybeIssueCertificate } from "@/lib/certificates";
import { getActiveEnrollment, getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Certificate", robots: { index: false } };

export default async function CertificatePage() {
  const user = await requireUser("/certificate");
  const course = await getFlagshipCourse();
  if (!course) redirect("/dashboard");
  if (!(await getActiveEnrollment(user.id, course.id))) redirect("/checkout");
  // Catches anyone who met the last requirement before automatic issuing existed, or while email was down.
  const certificate = (await db.certificate.findUnique({ where: { userId_courseId: { userId: user.id, courseId: course.id } } })) ?? (await maybeIssueCertificate(user.id, course.id));
  const { items } = await certificateRequirements(user.id, course.id);
  const done = items.filter((item) => item.done).length;

  return <div className="mx-auto grid max-w-3xl gap-8">
    <PageHeader eyebrow="Certificate" title={certificate && !certificate.revokedAt ? "Your certificate is ready" : "Earn your certificate"} description={certificate && !certificate.revokedAt ? undefined : `${done} of ${items.length} requirements complete. Your certificate is issued automatically when all are done.`} />
    {certificate?.revokedAt && <Alert tone="danger" title="This certificate was revoked">{certificate.revokedReason ?? "Please contact support for details."}</Alert>}
    {certificate && !certificate.revokedAt && <section className="card grid gap-5 p-6 sm:grid-cols-[auto_1fr] sm:items-center" aria-labelledby="ready">
      <Award aria-hidden className="size-12 text-accent" />
      <div className="grid gap-3">
        <h2 id="ready" className="font-display text-2xl font-semibold">{certificate.recipientName}</h2>
        <p className="text-muted">{certificate.courseTitle} · Completed {formatDate(certificate.completedAt)} · ID <span className="font-mono font-semibold text-ink">{certificate.publicId}</span></p>
        <div className="flex flex-wrap gap-3">
          <a href={`/api/certificates/${certificate.publicId}/pdf`} className={buttonClasses()}><Download aria-hidden className="size-4" />Download PDF</a>
          <Link href={`/verify/${certificate.publicId}`} className={buttonClasses({ variant: "secondary" })}>Public verification page<ExternalLink aria-hidden className="size-4" /></Link>
        </div>
        <p className="text-sm text-muted">Share the verification link on LinkedIn or your CV. Anyone can open it to confirm your certificate is genuine.</p>
      </div>
    </section>}
    {(!certificate || certificate.revokedAt) && <ol className="card divide-y divide-line">
      {items.map((item) => <li key={item.label} className="flex items-start gap-3 p-4">
        {item.done ? <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-success" /> : <Circle aria-hidden className="mt-0.5 size-5 shrink-0 text-line-strong" />}
        <div className="grid flex-1 gap-0.5">
          {item.href && !item.done ? <Link className="link font-semibold" href={item.href}>{item.label}</Link> : <span className="font-semibold">{item.label}</span>}
          {item.detail && <span className="text-sm text-muted">{item.detail}</span>}
        </div>
        <span className="sr-only">{item.done ? "Done" : "Not done"}</span>
      </li>)}
    </ol>}
    {certificate && !certificate.revokedAt && user.name !== certificate.recipientName && <Alert tone="info">Your certificate shows the name you had when it was issued. If it is wrong, email support and we will correct it.</Alert>}
  </div>;
}
