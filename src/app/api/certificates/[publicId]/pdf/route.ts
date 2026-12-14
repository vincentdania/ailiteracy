import { renderCertificatePdf } from "@/lib/certificate-pdf";
import { normaliseCertificateId } from "@/lib/certificates";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/guards";
import { can } from "@/lib/permissions";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** The certificate PDF, for its holder and for staff. Anyone can check a certificate on /verify. */
export async function GET(_request: Request, { params }: { params: Promise<{ publicId: string }> }) {
  const publicId = normaliseCertificateId((await params).publicId);
  const user = await getCurrentUser();
  if (!publicId || !user) return new Response("Not found", { status: 404 });
  const certificate = await db.certificate.findUnique({ where: { publicId } });
  if (!certificate || certificate.revokedAt || (certificate.userId !== user.id && !can(user.role, "certificates.manage") && !can(user.role, "students.view"))) return new Response("Not found", { status: 404 });
  const pdf = await renderCertificatePdf({ ...certificate, verifyUrl: siteUrl(`/verify/${certificate.publicId}`) });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="Learn-Hyrax-certificate-${certificate.publicId}.pdf"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
