import { beforeEach, describe, expect, it, vi } from "vitest";
import { createUser, hasDatabase, resetDatabase } from "./helpers";

let sessionUserId: string | null = null;
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw new Error(`REDIRECT:${url}`); },
  notFound: () => { throw new Error("NOT_FOUND"); },
}));
vi.mock("@/lib/auth", () => ({ auth: async () => (sessionUserId ? { user: { id: sessionUserId } } : null) }));

const { db } = await import("@/lib/db");
const { FLAGSHIP_COURSE_SLUG } = await import("@/lib/course");
const { saveLiveClassAction, cancelLiveClassAction, setRecordingAction } = await import("@/app/actions/admin/live-classes");
const { createSuggestionAction, toggleVoteAction } = await import("@/app/actions/suggestions");
const { updateSuggestionAction } = await import("@/app/actions/admin/suggestions");
const { saveSettingsAction } = await import("@/app/actions/admin/settings");
const { sendLiveClassReminders, sendRecordingNotices } = await import("@/lib/live-classes");
const { getSetting } = await import("@/lib/settings");
const { POST: runCron } = await import("@/app/api/cron/run/route");
const { dateToWatInput } = await import("@/lib/time");

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
const initial = { ok: false, message: "" };
const redirectOf = async (promise: Promise<unknown>) => {
  try { await promise; } catch (error) { const match = /^REDIRECT:(.*)$/.exec((error as Error).message); if (match) return match[1]!; throw error; }
  throw new Error("expected a redirect");
};

async function setup() {
  const course = await db.course.create({ data: { slug: FLAGSHIP_COURSE_SLUG, title: "Personal AI Agents Masterclass", tagline: "t", description: "d", priceKobo: 2_000_000, isPublished: true } });
  const student = await createUser({ name: "Chiamaka Eze" });
  const classmate = await createUser({ name: "Tunde Bello" });
  const suspended = await createUser({ name: "Gone Student" });
  await db.user.update({ where: { id: suspended.id }, data: { suspendedAt: new Date(), suspendedReason: "test" } });
  for (const user of [student, classmate, suspended]) await db.enrollment.create({ data: { userId: user.id, courseId: course.id } });
  const outsider = await createUser({ name: "Not Enrolled" });
  const instructor = await createUser({ role: "INSTRUCTOR" });
  const admin = await createUser({ role: "ADMIN" });
  return { course, student, classmate, outsider, instructor, admin };
}

const classForm = (overrides: Record<string, string> = {}) => form({
  title: "Week 1 live: install Hermes together",
  description: "We install Hermes step by step.",
  instructions: "",
  startsAt: dateToWatInput(new Date(Date.now() + 3 * 3_600_000)),
  durationMinutes: "60",
  platform: "GOOGLE_MEET",
  meetingUrl: "https://meet.google.com/abc-defg-hij",
  status: "PUBLISHED",
  ...overrides,
});

describe.skipIf(!hasDatabase)("live classes", () => {
  beforeEach(async () => { await resetDatabase(); sessionUserId = null; });

  it("only lets staff schedule classes, and checks the meeting link", async () => {
    const { student, instructor } = await setup();
    sessionUserId = student.id;
    await expect(saveLiveClassAction(initial, classForm())).rejects.toThrow(/permission/);
    sessionUserId = instructor.id;
    expect(await saveLiveClassAction(initial, classForm({ meetingUrl: "https://meet.google.evil.com/x" }))).toMatchObject({ ok: false });
    expect(await saveLiveClassAction(initial, classForm({ startsAt: dateToWatInput(new Date(Date.now() - 3_600_000)) }))).toMatchObject({ ok: false });
    expect(await redirectOf(saveLiveClassAction(initial, classForm()))).toMatch(/^\/admin\/live\/.+\?saved=1$/);
    const created = await db.liveClass.findFirstOrThrow();
    // Typed as WAT, stored as UTC.
    expect(dateToWatInput(created.startsAt)).toBe(classForm().get("startsAt"));
    expect(await db.auditLog.count({ where: { action: "live_class.created" } })).toBe(1);
  });

  it("sends one reminder per active student, once, even when runs overlap", async () => {
    const { student, classmate, instructor } = await setup();
    sessionUserId = instructor.id;
    await redirectOf(saveLiveClassAction(initial, classForm()));
    await redirectOf(saveLiveClassAction(initial, classForm({ title: "Too far away", startsAt: dateToWatInput(new Date(Date.now() + 48 * 3_600_000)) })));
    await redirectOf(saveLiveClassAction(initial, classForm({ title: "A draft", status: "DRAFT" })));

    const [first, second] = await Promise.all([sendLiveClassReminders(), sendLiveClassReminders()]);
    expect(first.classes + second.classes).toBe(1);
    const sent = await db.emailMessage.findMany({ where: { templateKey: "live_class_upcoming" } });
    expect(sent.map((email) => email.userId).sort()).toEqual([student.id, classmate.id].sort());
    expect((await sendLiveClassReminders()).classes).toBe(0);

    // Moving the class re-arms the reminder.
    const liveClass = await db.liveClass.findFirstOrThrow({ where: { title: "Week 1 live: install Hermes together" } });
    expect(await saveLiveClassAction(initial, classForm({ id: liveClass.id, startsAt: dateToWatInput(new Date(Date.now() + 5 * 3_600_000)) }))).toMatchObject({ ok: true, message: expect.stringMatching(/new reminder/) });
    expect((await db.liveClass.findUniqueOrThrow({ where: { id: liveClass.id } })).reminderSentAt).toBeNull();
  });

  it("respects the reminder switch in settings", async () => {
    const { instructor, admin } = await setup();
    sessionUserId = admin.id;
    expect(await saveSettingsAction(initial, form({ group: "liveClasses", platform: "ZOOM", durationMinutes: "90", meetingUrl: "", instructions: "", reminderHoursBefore: "24", recordingAvailable: "on" }))).toMatchObject({ ok: true });
    expect((await getSetting("email.notifications")).liveClassReminders).toBe(false);
    sessionUserId = instructor.id;
    await redirectOf(saveLiveClassAction(initial, classForm()));
    expect(await sendLiveClassReminders()).toEqual({ classes: 0, emails: 0 });
  });

  it("adds a recording after the class and emails students once", async () => {
    const { instructor } = await setup();
    sessionUserId = instructor.id;
    await redirectOf(saveLiveClassAction(initial, classForm()));
    const liveClass = await db.liveClass.findFirstOrThrow();
    expect(await setRecordingAction(initial, form({ id: liveClass.id, recordingUrl: "https://youtu.be/abc" }))).toMatchObject({ ok: false, message: expect.stringMatching(/hasn't started/) });

    await db.liveClass.update({ where: { id: liveClass.id }, data: { startsAt: new Date(Date.now() - 2 * 3_600_000) } });
    expect(await setRecordingAction(initial, form({ id: liveClass.id, recordingUrl: "javascript:alert(1)" }))).toMatchObject({ ok: false });
    expect(await setRecordingAction(initial, form({ id: liveClass.id, recordingUrl: "https://youtu.be/abc" }))).toMatchObject({ ok: true });
    expect(await sendRecordingNotices()).toEqual({ classes: 1, emails: 2 });
    expect(await sendRecordingNotices()).toEqual({ classes: 0, emails: 0 });
    expect(await setRecordingAction(initial, form({ id: liveClass.id, recordingUrl: "https://youtu.be/new" }))).toMatchObject({ ok: true, message: "Recording link updated." });
  });

  it("cancels a published class and deletes a draft", async () => {
    const { instructor } = await setup();
    sessionUserId = instructor.id;
    await redirectOf(saveLiveClassAction(initial, classForm()));
    await redirectOf(saveLiveClassAction(initial, classForm({ title: "Draft class", status: "DRAFT" })));
    const [published, draft] = await Promise.all([db.liveClass.findFirstOrThrow({ where: { status: "PUBLISHED" } }), db.liveClass.findFirstOrThrow({ where: { status: "DRAFT" } })]);
    expect(await cancelLiveClassAction(initial, form({ id: published.id }))).toMatchObject({ ok: true });
    expect((await db.liveClass.findUniqueOrThrow({ where: { id: published.id } })).status).toBe("CANCELLED");
    expect(await sendLiveClassReminders()).toEqual({ classes: 0, emails: 0 });
    expect(await redirectOf(cancelLiveClassAction(initial, form({ id: draft.id })))).toBe("/admin/live");
    expect(await db.liveClass.count({ where: { id: draft.id } })).toBe(0);
  });

  it("protects the scheduled job with the cron secret", async () => {
    process.env.CRON_SECRET = "a-very-long-cron-secret-for-tests-123";
    const call = (auth?: string) => runCron(new Request("http://localhost/api/cron/run", { method: "POST", headers: auth ? { authorization: auth } : {} }));
    expect((await call()).status).toBe(404);
    expect((await call("Bearer wrong")).status).toBe(404);
    const response = await call("Bearer a-very-long-cron-secret-for-tests-123");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, reminders: { classes: 0 }, recordings: { classes: 0 } });
    delete process.env.CRON_SECRET;
    expect((await call("Bearer ")).status).toBe(404);
  });
});

describe.skipIf(!hasDatabase)("feedback and suggestions", () => {
  beforeEach(async () => { await resetDatabase(); sessionUserId = null; });

  it("lets enrolled students post and vote once, and keeps feedback private", async () => {
    const { student, classmate, outsider } = await setup();
    sessionUserId = outsider.id;
    await expect(createSuggestionAction(initial, form({ type: "TOPIC", title: "Show Hermes with Google Calendar" }))).rejects.toThrow(/Enrol/);

    sessionUserId = student.id;
    expect(await createSuggestionAction(initial, form({ type: "TOPIC", title: "short" }))).toMatchObject({ ok: false });
    expect(await createSuggestionAction(initial, form({ type: "TOPIC", title: "Show Hermes with Google Calendar", details: "Step by step please" }))).toMatchObject({ ok: true });
    expect(await createSuggestionAction(initial, form({ type: "FEEDBACK", title: "Week 2 felt rushed to me" }))).toMatchObject({ ok: true, message: expect.stringMatching(/privately/) });
    const topic = await db.suggestion.findFirstOrThrow({ where: { type: "TOPIC" } });
    const feedback = await db.suggestion.findFirstOrThrow({ where: { type: "FEEDBACK" } });
    expect(topic).toMatchObject({ isPublic: true, voteCount: 1 });
    expect(feedback).toMatchObject({ isPublic: false, voteCount: 0 });

    sessionUserId = classmate.id;
    await Promise.all([toggleVoteAction(form({ suggestionId: topic.id })), toggleVoteAction(form({ suggestionId: topic.id }))]);
    const afterRace = await db.suggestion.findUniqueOrThrow({ where: { id: topic.id } });
    expect(afterRace.voteCount).toBe(await db.suggestionVote.count({ where: { suggestionId: topic.id } }));
    // Settle on a known state: the classmate has voted.
    if (!(await db.suggestionVote.findUnique({ where: { suggestionId_userId: { suggestionId: topic.id, userId: classmate.id } } }))) await toggleVoteAction(form({ suggestionId: topic.id }));
    expect((await db.suggestion.findUniqueOrThrow({ where: { id: topic.id } })).voteCount).toBe(2);
    await toggleVoteAction(form({ suggestionId: topic.id }));
    expect((await db.suggestion.findUniqueOrThrow({ where: { id: topic.id } })).voteCount).toBe(1);

    // Private feedback can't be voted on.
    await toggleVoteAction(form({ suggestionId: feedback.id }));
    expect(await db.suggestionVote.count({ where: { suggestionId: feedback.id } })).toBe(0);
  });

  it("lets staff reply, link a class, merge duplicates and hide items, but never publish private feedback", async () => {
    const { course, student, instructor } = await setup();
    sessionUserId = student.id;
    await createSuggestionAction(initial, form({ type: "DEMO_REQUEST", title: "Build a weekly report skill live" }));
    await createSuggestionAction(initial, form({ type: "DEMO_REQUEST", title: "Weekly report skill demo please" }));
    await createSuggestionAction(initial, form({ type: "FEEDBACK", title: "The quizzes are helpful" }));
    const [original, duplicate] = await db.suggestion.findMany({ where: { type: "DEMO_REQUEST" }, orderBy: { createdAt: "asc" } });
    const feedback = await db.suggestion.findFirstOrThrow({ where: { type: "FEEDBACK" } });
    const liveClass = await db.liveClass.create({ data: { courseId: course.id, title: "Week 3 live", startsAt: new Date(), platform: "ZOOM", meetingUrl: "https://zoom.us/j/1", status: "PUBLISHED" } });

    await expect(updateSuggestionAction(initial, form({ id: original!.id, status: "PLANNED", response: "", internalNote: "" }))).rejects.toThrow(/permission/);
    sessionUserId = instructor.id;
    expect(await updateSuggestionAction(initial, form({ id: original!.id, status: "ADDRESSED", response: "We built it live in week 3.", internalNote: "popular", liveClassId: liveClass.id }))).toMatchObject({ ok: true });
    expect(await db.suggestion.findUniqueOrThrow({ where: { id: original!.id } })).toMatchObject({ status: "ADDRESSED", response: "We built it live in week 3.", liveClassId: liveClass.id, respondedAt: expect.any(Date) });
    expect(await updateSuggestionAction(initial, form({ id: duplicate!.id, status: "REVIEWED", response: "", internalNote: "", duplicateOfId: duplicate!.id }))).toMatchObject({ ok: false });
    expect(await updateSuggestionAction(initial, form({ id: duplicate!.id, status: "REVIEWED", response: "", internalNote: "", duplicateOfId: original!.id, visibility: "hidden" }))).toMatchObject({ ok: true });
    expect(await db.suggestion.findUniqueOrThrow({ where: { id: duplicate!.id } })).toMatchObject({ duplicateOfId: original!.id, isPublic: false });
    expect(await updateSuggestionAction(initial, form({ id: feedback.id, status: "ADDRESSED", response: "Thank you!", internalNote: "", visibility: "public" }))).toMatchObject({ ok: true });
    expect((await db.suggestion.findUniqueOrThrow({ where: { id: feedback.id } })).isPublic).toBe(false);
    expect(await db.auditLog.count({ where: { action: "suggestion.updated" } })).toBe(3);
  });

  it("only accepts a Telegram link for the community setting, and only admins can change it", async () => {
    const { instructor, admin } = await setup();
    sessionUserId = instructor.id;
    await expect(saveSettingsAction(initial, form({ group: "community", telegramUrl: "https://t.me/+abc", communityMessage: "Hi" }))).rejects.toThrow(/permission/);
    sessionUserId = admin.id;
    expect(await saveSettingsAction(initial, form({ group: "community", telegramUrl: "https://example.com/group", communityMessage: "Hi" }))).toMatchObject({ ok: false });
    expect(await saveSettingsAction(initial, form({ group: "community", telegramUrl: "https://t.me/+AbCdEf123", communityMessage: "Join us" }))).toMatchObject({ ok: true });
    expect(await getSetting("community.telegramUrl")).toBe("https://t.me/+AbCdEf123");
    expect(await saveSettingsAction(initial, form({ group: "instructor", show: "on", name: "", title: "", bio: "", photoUrl: "" }))).toMatchObject({ ok: false });
    expect(await db.auditLog.count({ where: { action: "settings.updated" } })).toBe(1);
  });
});
