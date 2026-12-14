import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { reinstateCertificateAction, revokeCertificateAction } from "@/app/actions/admin/commerce";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { normaliseCertificateId } from "@/lib/certificates";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Certificates" };

export default async function AdminCertificatesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePermission("certificates.manage", "/admin/certificates");
  const q = ((await searchParams).q ?? "").trim().slice(0, 120);
  const publicId = normaliseCertificateId(q);
  const where: Prisma.CertificateWhereInput = q ? { OR: [...(publicId ? [{ publicId }] : []), { recipientName: { contains: q, mode: "insensitive" } }, { user: { email: { contains: q, mode: "insensitive" } } }] } : {};
  const [certificates, issued, revoked] = await Promise.all([
    db.certificate.findMany({ where, orderBy: { issuedAt: "desc" }, take: 100, include: { user: { select: { id: true, email: true } } } }),
    db.certificate.count(),
    db.certificate.count({ where: { revokedAt: { not: null } } }),
  ]);
  return <div className="grid max-w-4xl gap-6">
    <PageHeader title="Certificates" description={`${issued} issued, ${revoked} revoked. Certificates are issued automatically when a student meets every requirement.`} />
    <form className="flex flex-wrap items-end gap-3" role="search">
      <label className="grid gap-1 text-sm font-semibold">Search<input name="q" defaultValue={q} placeholder="Certificate ID, name or email" className="h-10 w-72 rounded-lg border border-line-strong bg-surface px-3 font-normal" /></label>
      <button className={buttonClasses({ variant: "secondary", size: "sm" })}>Search</button>
    </form>
    {certificates.length === 0 ? <p className="text-muted">{q ? "No certificates match." : "No certificates yet."}</p> : <ul className="grid gap-3">{certificates.map((certificate) => <li key={certificate.id} className="card grid gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="grid gap-0.5"><span className="font-semibold">{certificate.recipientName}</span><span className="text-xs text-muted"><Link className="link" href={`/admin/users/${certificate.user.id}`}>{certificate.user.email}</Link> · issued {formatDate(certificate.issuedAt)}</span></span>
        <span className="flex items-center gap-2"><Link className="link font-mono text-sm" href={`/verify/${certificate.publicId}`} target="_blank">{certificate.publicId}</Link>{certificate.revokedAt ? <Badge tone="danger">Revoked</Badge> : <Badge tone="success">Valid</Badge>}</span>
      </div>
      <div className="flex flex-wrap gap-3 text-sm"><a className="link" href={`/api/certificates/${certificate.publicId}/pdf`}>Download PDF</a></div>
      {certificate.revokedAt
        ? <ActionForm action={reinstateCertificateAction} submitLabel="Reinstate" pendingText="Saving…" variant="secondary"><input type="hidden" name="id" value={certificate.id} /><p className="text-sm text-muted">Revoked {formatDate(certificate.revokedAt)}: {certificate.revokedReason}</p></ActionForm>
        : <details><summary className="cursor-pointer text-sm font-semibold text-danger">Revoke</summary>
          <ActionForm action={revokeCertificateAction} submitLabel="Revoke certificate" pendingText="Revoking…" variant="danger" className="mt-3"><input type="hidden" name="id" value={certificate.id} /><TextField label="Reason (kept in the audit log)" name="reason" required minLength={5} maxLength={300} /><p className="text-xs text-muted">The verification page will say the certificate was revoked, and the PDF can no longer be downloaded.</p></ActionForm>
        </details>}
    </li>)}</ul>}
  </div>;
}
