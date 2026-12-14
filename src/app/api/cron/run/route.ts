import { timingSafeEqual } from "node:crypto";
import { sendLiveClassReminders, sendRecordingNotices } from "@/lib/live-classes";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function authorised(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 24) return false;
  const given = Buffer.from(request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "");
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * The scheduled job, called every 10 minutes by the server's crontab:
 * live class reminders and "recording available" emails. Safe to run often
 * and in overlap: each class is claimed before anyone is emailed.
 */
export async function POST(request: Request) {
  if (!authorised(request)) return new Response("Not found", { status: 404 });
  const now = new Date();
  const [reminders, recordings] = [await sendLiveClassReminders(now), await sendRecordingNotices(now)];
  return Response.json({ ok: true, ranAt: now.toISOString(), reminders, recordings }, { headers: { "cache-control": "no-store" } });
}
