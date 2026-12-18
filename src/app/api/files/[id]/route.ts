import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/guards";
import { hasCourseAccess } from "@/lib/learning";
import { can } from "@/lib/permissions";
import { isInlineMime, readUpload } from "@/lib/uploads";

export const dynamic = "force-dynamic";

/**
 * Serves an uploaded file to someone allowed to see it:
 * its owner, staff who review submissions or manage content, or (for course
 * resources and recordings) any student with access to the course.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return new Response("Not found", { status: 404 });
  const file = await db.fileUpload.findUnique({ where: { id: id.slice(0, 40) } });
  if (!file) return new Response("Not found", { status: 404 });

  let allowed = file.ownerId === user.id || can(user.role, "submissions.review") || can(user.role, "content.manage");
  if (!allowed && (file.purpose === "RESOURCE" || file.purpose === "RECORDING")) {
    const course = await getFlagshipCourse();
    allowed = Boolean(course && (await hasCourseAccess(user, course.id)));
  }
  if (!allowed) return new Response("Not found", { status: 404 });

  let bytes: Buffer;
  try { bytes = await readUpload(file.storageKey); }
  catch { return new Response("This file is no longer available.", { status: 410 }); }

  const inline = new URL(request.url).searchParams.get("view") === "1" && isInlineMime(file.mimeType);
  const encoded = encodeURIComponent(file.originalName);
  const asciiName = file.originalName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": file.mimeType,
      "content-length": String(bytes.length),
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${asciiName}"; filename*=UTF-8''${encoded}`,
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      "cache-control": "private, no-store",
    },
  });
}
