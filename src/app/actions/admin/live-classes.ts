"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { AdminActionState } from "@/app/actions/admin/users";
import { audit } from "@/lib/audit";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { assertPermission } from "@/lib/guards";
import { isValidMeetingUrl, isValidRecordingUrl } from "@/lib/live-classes";
import { watInputToDate } from "@/lib/time";

const classSchema = z.object({
  id: z.string().max(40).optional(),
  title: z.string().trim().min(4, "Give the class a title.").max(140),
  description: z.string().trim().max(3000),
  instructions: z.string().trim().max(1000),
  moduleId: z.string().max(40).optional(),
  startsAt: z.string().trim(),
  durationMinutes: z.coerce.number().int().min(15, "Classes are at least 15 minutes.").max(240, "Classes are at most 4 hours."),
  platform: z.enum(["ZOOM", "GOOGLE_MEET"]),
  meetingUrl: z.string().trim().max(500),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

function revalidateLive(id?: string) {
  revalidatePath("/admin/live");
  revalidatePath("/live");
  revalidatePath("/dashboard");
  if (id) { revalidatePath(`/admin/live/${id}`); revalidatePath(`/live/${id}`); }
}

/** Creates or updates a live class. Moving a class resets its reminder so students hear about the new time. */
export async function saveLiveClassAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("liveClasses.manage");
  const parsed = classSchema.safeParse({
    id: formData.get("id") || undefined,
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    instructions: formData.get("instructions") ?? "",
    moduleId: formData.get("moduleId") || undefined,
    startsAt: formData.get("startsAt") ?? "",
    durationMinutes: formData.get("durationMinutes"),
    platform: formData.get("platform"),
    meetingUrl: formData.get("meetingUrl") ?? "",
    status: formData.get("status"),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  const input = parsed.data;
  const startsAt = watInputToDate(input.startsAt);
  if (!startsAt) return { ok: false, message: "Enter the date and start time (WAT)." };
  if (!isValidMeetingUrl(input.platform, input.meetingUrl)) return { ok: false, message: input.platform === "ZOOM" ? "Paste the Zoom link, starting https:// and on zoom.us." : "Paste the Google Meet link, starting https://meet.google.com/." };
  const course = await getFlagshipCourse();
  if (!course) return { ok: false, message: "The course has not been set up." };
  const weekModule = input.moduleId ? await db.module.findFirst({ where: { id: input.moduleId, courseId: course.id }, select: { id: true } }) : null;
  const data = { title: input.title, description: input.description, instructions: input.instructions, moduleId: weekModule?.id ?? null, startsAt, durationMinutes: input.durationMinutes, platform: input.platform, meetingUrl: input.meetingUrl, status: input.status };

  if (!input.id) {
    if (input.status === "PUBLISHED" && startsAt < new Date()) return { ok: false, message: "That time has passed. Check the date, or save it as a draft." };
    const created = await db.liveClass.create({ data: { ...data, courseId: course.id, createdById: actor.id } });
    await audit({ actorId: actor.id, action: "live_class.created", targetType: "LiveClass", targetId: created.id, details: { title: created.title, startsAt: startsAt.toISOString(), status: created.status } });
    revalidateLive();
    redirect(`/admin/live/${created.id}?saved=1`);
  }

  const existing = await db.liveClass.findFirst({ where: { id: input.id, courseId: course.id } });
  if (!existing) return { ok: false, message: "That class no longer exists." };
  if (existing.status === "CANCELLED") return { ok: false, message: "This class is cancelled. Schedule a new class instead." };
  const moved = existing.startsAt.getTime() !== startsAt.getTime();
  await db.liveClass.update({ where: { id: existing.id }, data: { ...data, ...(moved ? { reminderSentAt: null } : {}) } });
  await audit({ actorId: actor.id, action: "live_class.updated", targetType: "LiveClass", targetId: existing.id, details: { title: data.title, status: data.status, ...(moved ? { from: existing.startsAt.toISOString(), to: startsAt.toISOString() } : {}) } });
  revalidateLive(existing.id);
  return { ok: true, message: moved && existing.reminderSentAt ? "Saved. Students will get a new reminder for the new time." : "Saved." };
}

const idSchema = z.object({ id: z.string().min(1).max(40) });

export async function cancelLiveClassAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("liveClasses.manage");
  const { id } = idSchema.parse({ id: formData.get("id") });
  const existing = await db.liveClass.findUnique({ where: { id } });
  if (!existing || existing.status === "CANCELLED") return { ok: false, message: "That class can't be cancelled." };
  if (existing.status === "DRAFT") {
    await db.liveClass.delete({ where: { id } });
    await audit({ actorId: actor.id, action: "live_class.draft_deleted", targetType: "LiveClass", targetId: id, details: { title: existing.title } });
    revalidateLive();
    redirect("/admin/live");
  }
  await db.liveClass.update({ where: { id }, data: { status: "CANCELLED" } });
  await audit({ actorId: actor.id, action: "live_class.cancelled", targetType: "LiveClass", targetId: id, details: { title: existing.title } });
  revalidateLive(id);
  return { ok: true, message: "Class cancelled. Students see it as cancelled. Tell them in the Telegram group too." };
}

const recordingSchema = z.object({ id: z.string().min(1).max(40), recordingUrl: z.string().trim().max(500) });

/** Adds, replaces or removes the recording link. Students are emailed by the scheduled job the first time one is added. */
export async function setRecordingAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("liveClasses.manage");
  const { id, recordingUrl } = recordingSchema.parse({ id: formData.get("id"), recordingUrl: formData.get("recordingUrl") ?? "" });
  const existing = await db.liveClass.findUnique({ where: { id } });
  if (!existing || existing.status !== "PUBLISHED") return { ok: false, message: "Recordings can only be added to published classes." };
  if (recordingUrl && !isValidRecordingUrl(recordingUrl)) return { ok: false, message: "Paste a link starting with https://, for example an unlisted YouTube video or a shared Google Drive file." };
  if (recordingUrl && existing.startsAt > new Date()) return { ok: false, message: "This class hasn't started yet." };
  await db.liveClass.update({ where: { id }, data: recordingUrl ? { recordingUrl, recordingAddedAt: existing.recordingAddedAt ?? new Date() } : { recordingUrl: null } });
  await audit({ actorId: actor.id, action: recordingUrl ? "live_class.recording_set" : "live_class.recording_removed", targetType: "LiveClass", targetId: id, details: { title: existing.title } });
  revalidateLive(id);
  if (!recordingUrl) return { ok: true, message: "Recording removed." };
  return { ok: true, message: existing.recordingNotifiedAt ? "Recording link updated." : "Recording added. Students will be emailed within about 10 minutes." };
}

const resourceSchema = z.object({ liveClassId: z.string().min(1).max(40), title: z.string().trim().min(2, "Give the link a title.").max(140), url: z.string().trim().url("Paste a full link starting with https://.").max(500) });

export async function addLiveClassResourceAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("liveClasses.manage");
  const parsed = resourceSchema.safeParse({ liveClassId: formData.get("liveClassId"), title: formData.get("title"), url: formData.get("url") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  if (!parsed.data.url.startsWith("https://")) return { ok: false, message: "Use a link starting with https://." };
  const liveClass = await db.liveClass.findUnique({ where: { id: parsed.data.liveClassId } });
  if (!liveClass) return { ok: false, message: "That class no longer exists." };
  const position = await db.resource.count({ where: { liveClassId: liveClass.id } });
  const resource = await db.resource.create({ data: { courseId: liveClass.courseId, liveClassId: liveClass.id, kind: "LINK", title: parsed.data.title, url: parsed.data.url, position } });
  await audit({ actorId: actor.id, action: "live_class.resource_added", targetType: "LiveClass", targetId: liveClass.id, details: { resourceId: resource.id, title: resource.title } });
  revalidateLive(liveClass.id);
  return { ok: true, message: "Link added." };
}

export async function removeLiveClassResourceAction(formData: FormData) {
  const actor = await assertPermission("liveClasses.manage");
  const resourceId = z.string().min(1).max(40).parse(formData.get("resourceId"));
  const resource = await db.resource.findUnique({ where: { id: resourceId } });
  if (!resource?.liveClassId) return;
  await db.resource.delete({ where: { id: resource.id } });
  await audit({ actorId: actor.id, action: "live_class.resource_removed", targetType: "LiveClass", targetId: resource.liveClassId, details: { title: resource.title } });
  revalidateLive(resource.liveClassId);
}
