import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/guards";
import { hasCourseAccess } from "@/lib/learning";
import { liveClassIcs } from "@/lib/live-classes";

export const dynamic = "force-dynamic";

/** Calendar invite for enrolled students. It contains the meeting link, so it is never public. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const course = await getFlagshipCourse();
  if (!user || !course || !(await hasCourseAccess(user, course.id))) return new Response("Not found", { status: 404 });
  const liveClass = await db.liveClass.findFirst({ where: { id: id.slice(0, 40), courseId: course.id, status: { in: ["PUBLISHED", "CANCELLED"] } } });
  if (!liveClass) return new Response("Not found", { status: 404 });
  return new Response(liveClassIcs(liveClass), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="learn-hyrax-live-class.ics"`,
      "cache-control": "private, no-store",
    },
  });
}
