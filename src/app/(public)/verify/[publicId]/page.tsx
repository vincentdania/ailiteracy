import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ShieldX } from "lucide-react";
import { normaliseCertificateId } from "@/lib/certificates";
import { db } from "@/lib/db";
import { enforceRateLimit } from "@/lib/redis";
import { formatDate } from "@/lib/time";
import { headers } from "next/headers";

type Props = { params: Promise<{ publicId: string }> };

async function lookup(raw: string) {
  const publicId = normaliseCertificateId(raw);
  if (!publicId) return { publicId: raw.slice(0, 20), certificate: null };
  const certificate = await db.certificate.findUnique({ where: { publicId }, select: { publicId: true, recipientName: true, courseTitle: true, completedAt: true, signatoryName: true, signatoryTitle: true, revokedAt: true } });
  return { publicId, certificate };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { certificate } = await lookup((await params).publicId);
  const valid = certificate && !certificate.revokedAt;
  return {
    title: valid ? `Certificate verified: ${certificate.recipientName}` : "Certificate not found",
    description: valid ? `${certificate.recipientName} completed the ${certificate.courseTitle} on ${formatDate(certificate.completedAt)}.` : "No valid Learn Hyrax certificate matches this ID.",
    robots: { index: false, follow: false },
  };
}

export default async function VerifyCertificatePage({ params }: Props) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = await enforceRateLimit(`verify:${ip}`, 60, 10 * 60);
  const { publicId, certificate } = limit.allowed ? await lookup((await params).publicId) : { publicId: "", certificate: null };
  const valid = certificate && !certificate.revokedAt;

  return <section className="shell-narrow grid gap-6 py-16 sm:py-20">
    <p className="eyebrow">Certificate verification</p>
    {!limit.allowed ? <div className="card grid gap-2 p-6"><h1 className="font-display text-2xl font-semibold">Too many checks</h1><p className="text-body">Please wait a few minutes and try again.</p></div>
      : valid ? <div className="card grid gap-6 border-success p-6 sm:p-8">
        <div className="flex items-center gap-3 text-success"><BadgeCheck aria-hidden className="size-8" /><h1 className="font-display text-2xl font-semibold">This certificate is genuine</h1></div>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div><dt className="text-sm text-muted">Awarded to</dt><dd className="font-display text-2xl font-semibold">{certificate.recipientName}</dd></div>
          <div><dt className="text-sm text-muted">Course</dt><dd className="text-lg font-semibold">{certificate.courseTitle}</dd></div>
          <div><dt className="text-sm text-muted">Completed</dt><dd className="font-semibold">{formatDate(certificate.completedAt)}</dd></div>
          <div><dt className="text-sm text-muted">Certificate ID</dt><dd className="font-mono font-semibold">{certificate.publicId}</dd></div>
          <div className="sm:col-span-2"><dt className="text-sm text-muted">Issued by</dt><dd className="font-semibold">Hyrax · signed by {certificate.signatoryName}, {certificate.signatoryTitle}</dd></div>
        </dl>
        <p className="text-sm text-muted">The holder completed every required lesson, passed the course quizzes, submitted the weekly practical assignments and had a final project approved by Hyrax.</p>
      </div>
      : <div className="card grid gap-3 p-6 sm:p-8">
        <div className="flex items-center gap-3 text-danger"><ShieldX aria-hidden className="size-8" /><h1 className="font-display text-2xl font-semibold">{certificate?.revokedAt ? "This certificate has been revoked" : "No certificate found"}</h1></div>
        <p className="text-body">{certificate?.revokedAt ? `Certificate ${certificate.publicId} is no longer valid.` : <>We couldn&apos;t find a valid certificate with the ID <span className="font-mono font-semibold">{publicId}</span>. Check the ID and try again.</>}</p>
      </div>}
    <p><Link className="link" href="/verify">Check another certificate</Link></p>
  </section>;
}
