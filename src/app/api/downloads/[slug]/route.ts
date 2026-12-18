import { siteUrl } from "@/lib/utils";
import { getFlagshipCourse } from "@/lib/course";
import { getCurrentUser } from "@/lib/guards";
import { hasCourseAccess } from "@/lib/learning";
import { DOWNLOADS, downloadBytes, isDownloadSlug } from "@/lib/starter-kit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Paid course downloads (cheat sheets), for enrolled students and staff only. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isDownloadSlug(slug)) return new Response("Not found", { status: 404 });
  const user = await getCurrentUser();
  if (!user) return Response.redirect(siteUrl("/login?next=/learn"), 303);
  const course = await getFlagshipCourse();
  if (!course || !(await hasCourseAccess(user, course.id))) return Response.redirect(siteUrl("/checkout"), 303);
  const bytes = downloadBytes(slug);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": "application/pdf",
      "content-length": String(bytes.length),
      "content-disposition": `attachment; filename="${DOWNLOADS[slug].filename}"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
