import { siteUrl } from "@/lib/utils";
import { getFlagshipCourse } from "@/lib/course";
import { getCurrentUser } from "@/lib/guards";
import { hasCourseAccess } from "@/lib/learning";
import { STARTER_KIT_FILENAME, starterKitZip } from "@/lib/starter-kit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** The Personal AI Agent Starter Kit, for enrolled students and staff only. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.redirect(siteUrl("/login?next=/learn"), 303);
  const course = await getFlagshipCourse();
  if (!course || !(await hasCourseAccess(user, course.id))) return Response.redirect(siteUrl("/checkout"), 303);
  const { bytes } = starterKitZip();
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": "application/zip",
      "content-length": String(bytes.length),
      "content-disposition": `attachment; filename="${STARTER_KIT_FILENAME}"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
