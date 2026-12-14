import type { LiveClass, MeetingPlatform } from "@prisma/client";
import { db } from "@/lib/db";
import { sendTemplatedEmail } from "@/lib/email/send";
import { getSetting } from "@/lib/settings";
import { formatDateTimeWat } from "@/lib/time";
import { siteUrl } from "@/lib/utils";

export const PLATFORM_LABEL: Record<MeetingPlatform, string> = { ZOOM: "Zoom", GOOGLE_MEET: "Google Meet" };

/** Students can open the join link from this long before the start. */
export const JOIN_OPENS_MINUTES = 15;

export type LiveClassPhase = "cancelled" | "upcoming" | "joinable" | "ended";

export function endsAt(liveClass: Pick<LiveClass, "startsAt" | "durationMinutes">) {
  return new Date(liveClass.startsAt.getTime() + liveClass.durationMinutes * 60_000);
}

/** Where a class is in its life, used to decide which button a student sees. */
export function liveClassPhase(liveClass: Pick<LiveClass, "startsAt" | "durationMinutes" | "status">, now = new Date()): LiveClassPhase {
  if (liveClass.status === "CANCELLED") return "cancelled";
  if (now >= endsAt(liveClass)) return "ended";
  if (now.getTime() >= liveClass.startsAt.getTime() - JOIN_OPENS_MINUTES * 60_000) return "joinable";
  return "upcoming";
}

/** Only these hosts are accepted as meeting links, so a typo can't send students somewhere else. */
const MEETING_HOSTS: Record<MeetingPlatform, RegExp> = {
  ZOOM: /^([a-z0-9-]+\.)?zoom\.(us|com)$/i,
  GOOGLE_MEET: /^meet\.google\.com$/i,
};

export function isValidMeetingUrl(platform: MeetingPlatform, value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && MEETING_HOSTS[platform].test(url.hostname);
  } catch {
    return false;
  }
}

/** Recordings are links to where the video is hosted (YouTube unlisted, Google Drive, Zoom cloud, Vimeo). */
export function isValidRecordingUrl(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function icsEscape(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function icsDate(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Folds long lines at 75 octets as RFC 5545 asks. */
function fold(line: string) {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 74) { parts.push(rest.slice(0, 74)); rest = ` ${rest.slice(74)}`; }
  parts.push(rest);
  return parts.join("\r\n");
}

/** A calendar invite (.ics) for one live class. Times are in UTC, so every calendar shows the right local time. */
export function liveClassIcs(liveClass: Pick<LiveClass, "id" | "title" | "description" | "startsAt" | "durationMinutes" | "platform" | "meetingUrl" | "status" | "updatedAt">) {
  const pageUrl = `${siteUrl()}/live/${liveClass.id}`;
  const description = [liveClass.description, `Join on ${PLATFORM_LABEL[liveClass.platform]}: ${liveClass.meetingUrl}`, `Class page: ${pageUrl}`].filter(Boolean).join("\n\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hyrax//Learn Hyrax//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:live-class-${liveClass.id}@learn.hyrax.ng`,
    `DTSTAMP:${icsDate(liveClass.updatedAt)}`,
    `DTSTART:${icsDate(liveClass.startsAt)}`,
    `DTEND:${icsDate(endsAt(liveClass))}`,
    `SUMMARY:${icsEscape(`Live class: ${liveClass.title}`)}`,
    `DESCRIPTION:${icsEscape(description)}`,
    `LOCATION:${icsEscape(liveClass.meetingUrl)}`,
    `URL:${pageUrl}`,
    `STATUS:${liveClass.status === "CANCELLED" ? "CANCELLED" : "CONFIRMED"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

/** Published classes for students: the next ones first, then past ones with the newest first. */
export async function studentLiveClasses(courseId: string, now = new Date()) {
  const classes = await db.liveClass.findMany({
    where: { courseId, status: { in: ["PUBLISHED", "CANCELLED"] } },
    orderBy: { startsAt: "asc" },
    include: { module: { select: { weekNumber: true, title: true } }, resources: { where: { isPublished: true }, orderBy: { position: "asc" } } },
  });
  const upcoming = classes.filter((item) => endsAt(item) > now && !(item.status === "CANCELLED" && item.startsAt < now));
  const past = classes.filter((item) => item.status === "PUBLISHED" && endsAt(item) <= now).reverse();
  return { upcoming, past };
}

export async function nextLiveClass(courseId: string, now = new Date()) {
  const { upcoming } = await studentLiveClasses(courseId, now);
  return upcoming.find((item) => item.status === "PUBLISHED") ?? null;
}

async function activeStudents(courseId: string) {
  return db.user.findMany({
    where: { suspendedAt: null, enrollments: { some: { courseId, status: "ACTIVE" } } },
    select: { id: true, name: true, email: true },
  });
}

/**
 * Emails every active student about classes starting within the reminder window.
 * Each class is claimed with a conditional update first, so two overlapping runs
 * never send the same reminder twice; per-student dedupe keys cover retries.
 */
export async function sendLiveClassReminders(now = new Date()) {
  const settings = await getSetting("email.notifications");
  if (!settings.liveClassReminders) return { classes: 0, emails: 0 };
  const windowEnd = new Date(now.getTime() + settings.reminderHoursBefore * 3_600_000);
  const due = await db.liveClass.findMany({ where: { status: "PUBLISHED", reminderSentAt: null, startsAt: { gt: now, lte: windowEnd } } });
  let classes = 0;
  let emails = 0;
  for (const liveClass of due) {
    const claimed = await db.liveClass.updateMany({ where: { id: liveClass.id, reminderSentAt: null }, data: { reminderSentAt: now } });
    if (claimed.count === 0) continue;
    classes++;
    for (const student of await activeStudents(liveClass.courseId)) {
      const result = await sendTemplatedEmail({
        template: "live_class_upcoming",
        to: student.email,
        userId: student.id,
        dedupeKey: `live_class_upcoming:${liveClass.id}:${student.id}`,
        variables: {
          name: student.name.split(" ")[0] ?? student.name,
          title: liveClass.title,
          startsAt: formatDateTimeWat(liveClass.startsAt),
          platform: PLATFORM_LABEL[liveClass.platform],
          description: liveClass.description,
          joinUrl: `${siteUrl()}/live/${liveClass.id}`,
        },
      });
      if (result.status === "SENT") emails++;
    }
  }
  return { classes, emails };
}

/** Emails active students once a recording has been added to a class. */
export async function sendRecordingNotices(now = new Date()) {
  const settings = await getSetting("email.notifications");
  const ready = await db.liveClass.findMany({ where: { status: "PUBLISHED", recordingAddedAt: { not: null }, recordingNotifiedAt: null } });
  let classes = 0;
  let emails = 0;
  for (const liveClass of ready) {
    const claimed = await db.liveClass.updateMany({ where: { id: liveClass.id, recordingNotifiedAt: null }, data: { recordingNotifiedAt: now } });
    if (claimed.count === 0 || !settings.recordingAvailable) continue;
    classes++;
    for (const student of await activeStudents(liveClass.courseId)) {
      const result = await sendTemplatedEmail({
        template: "recording_available",
        to: student.email,
        userId: student.id,
        dedupeKey: `recording_available:${liveClass.id}:${student.id}`,
        variables: { name: student.name.split(" ")[0] ?? student.name, title: liveClass.title, recordingPageUrl: `${siteUrl()}/live/${liveClass.id}` },
      });
      if (result.status === "SENT") emails++;
    }
  }
  return { classes, emails };
}
