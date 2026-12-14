import { z } from "zod";
import { db } from "@/lib/db";

/**
 * Admin-editable platform settings. Each key has a schema and a default, so the
 * site works before an admin has saved anything and bad values are never read.
 * The course price lives on the Course row, not here.
 */
const optionalUrl = z.string().trim().url().or(z.literal(""));

export const SETTING_SCHEMAS = {
  "community.telegramUrl": optionalUrl,
  "community.message": z.string().trim().max(600),
  "instructor.profile": z.object({
    show: z.boolean(),
    name: z.string().trim().max(120),
    title: z.string().trim().max(160),
    bio: z.string().trim().max(2000),
    photoUrl: optionalUrl,
  }),
  "certificate.signatory": z.object({ name: z.string().trim().min(2).max(120), title: z.string().trim().min(2).max(160) }),
  "liveClass.defaults": z.object({
    platform: z.enum(["ZOOM", "GOOGLE_MEET"]),
    durationMinutes: z.number().int().min(15).max(240),
    meetingUrl: optionalUrl,
    instructions: z.string().trim().max(1000),
  }),
  "email.notifications": z.object({
    liveClassReminders: z.boolean(),
    recordingAvailable: z.boolean(),
    reminderHoursBefore: z.number().int().min(1).max(72),
  }),
  "support.email": z.string().trim().email(),
  "site.announcement": z.string().trim().max(240),
  "refund.policy": z.string().trim().max(600),
} as const;

export type SettingKey = keyof typeof SETTING_SCHEMAS;
export type SettingValue<K extends SettingKey> = z.infer<(typeof SETTING_SCHEMAS)[K]>;

export const SETTING_DEFAULTS: { [K in SettingKey]: SettingValue<K> } = {
  "community.telegramUrl": "",
  "community.message": "Telegram is our official community for discussions, questions, announcements and peer support. Join to get help from classmates and the Hyrax team.",
  "instructor.profile": { show: false, name: "", title: "", bio: "", photoUrl: "" },
  "certificate.signatory": { name: "Vincent Dania", title: "Chief Executive Officer" },
  "liveClass.defaults": { platform: "GOOGLE_MEET", durationMinutes: 60, meetingUrl: "", instructions: "" },
  "email.notifications": { liveClassReminders: true, recordingAvailable: true, reminderHoursBefore: 24 },
  "support.email": process.env.SUPPORT_EMAIL || "team@hyrax.ng",
  "site.announcement": "",
  "refund.policy": "Email Support within 24 hours of purchase for a full refund of the course price. Use the email address you used at checkout.",
};

export function parseSetting<K extends SettingKey>(key: K, value: unknown): SettingValue<K> {
  const parsed = SETTING_SCHEMAS[key].safeParse(value);
  return (parsed.success ? parsed.data : SETTING_DEFAULTS[key]) as SettingValue<K>;
}

export async function getSetting<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
  const row = await db.setting.findUnique({ where: { key } });
  return row ? parseSetting(key, row.value) : SETTING_DEFAULTS[key];
}

export async function getSettings<K extends SettingKey>(keys: readonly K[]): Promise<{ [P in K]: SettingValue<P> }> {
  const rows = await db.setting.findMany({ where: { key: { in: [...keys] } } });
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  return Object.fromEntries(keys.map((key) => [key, byKey.has(key) ? parseSetting(key, byKey.get(key)) : SETTING_DEFAULTS[key]])) as { [P in K]: SettingValue<P> };
}

/** Validates and saves a setting. Throws a ZodError on invalid input. */
export async function saveSetting<K extends SettingKey>(key: K, value: unknown, updatedById: string) {
  const parsed = SETTING_SCHEMAS[key].parse(value);
  await db.setting.upsert({ where: { key }, create: { key, value: parsed, updatedById }, update: { value: parsed, updatedById } });
  return parsed as SettingValue<K>;
}
