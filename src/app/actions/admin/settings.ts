"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import type { AdminActionState } from "@/app/actions/admin/users";
import { audit } from "@/lib/audit";
import { assertPermission } from "@/lib/guards";
import { saveSetting, type SettingKey } from "@/lib/settings";

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();
const number = (formData: FormData, name: string) => Number(formData.get(name));
const checked = (formData: FormData, name: string) => formData.get(name) === "on";

/** Each settings card saves one group. Values are validated by the setting's schema. */
const GROUPS = {
  community: (data: FormData) => ({ "community.telegramUrl": text(data, "telegramUrl"), "community.message": text(data, "communityMessage") }),
  liveClasses: (data: FormData) => ({
    "liveClass.defaults": { platform: text(data, "platform"), durationMinutes: number(data, "durationMinutes"), meetingUrl: text(data, "meetingUrl"), instructions: text(data, "instructions") },
    "email.notifications": { liveClassReminders: checked(data, "liveClassReminders"), recordingAvailable: checked(data, "recordingAvailable"), reminderHoursBefore: number(data, "reminderHoursBefore") },
  }),
  site: (data: FormData) => ({ "support.email": text(data, "supportEmail"), "site.announcement": text(data, "announcement"), "refund.policy": text(data, "refundPolicy") }),
  instructor: (data: FormData) => ({
    "instructor.profile": { show: checked(data, "show"), name: text(data, "name"), title: text(data, "title"), bio: text(data, "bio"), photoUrl: text(data, "photoUrl") },
  }),
  certificate: (data: FormData) => ({ "certificate.signatory": { name: text(data, "signatoryName"), title: text(data, "signatoryTitle") } }),
} satisfies Record<string, (data: FormData) => Partial<Record<SettingKey, unknown>>>;

const LABELS: Record<string, string> = {
  "community.telegramUrl": "Telegram link", "community.message": "Community message", "liveClass.defaults": "Live class defaults",
  "email.notifications": "Email notifications", "support.email": "Support email", "site.announcement": "Announcement",
  "refund.policy": "Refund policy", "instructor.profile": "Instructor profile", "certificate.signatory": "Certificate signatory",
};

export async function saveSettingsAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("settings.manage");
  const group = String(formData.get("group")) as keyof typeof GROUPS;
  if (!(group in GROUPS)) return { ok: false, message: "Unknown settings group." };
  const values = GROUPS[group](formData) as Partial<Record<SettingKey, unknown>>;
  if (group === "community" && values["community.telegramUrl"] && !/^https:\/\/(t\.me|telegram\.me)\//i.test(String(values["community.telegramUrl"]))) {
    return { ok: false, message: "Paste the Telegram invite link, starting https://t.me/." };
  }
  if (group === "instructor") {
    const profile = values["instructor.profile"] as { show: boolean; name: string; bio: string };
    if (profile.show && (!profile.name || !profile.bio)) return { ok: false, message: "Add a name and bio before showing the instructor section." };
  }
  try {
    for (const [key, value] of Object.entries(values)) await saveSetting(key as SettingKey, value, actor.id);
  } catch (error) {
    if (error instanceof ZodError) {
      const issue = error.issues[0];
      return { ok: false, message: `Check ${issue?.path.join(" ") || "the form"}: ${issue?.message ?? "invalid value"}.` };
    }
    throw error;
  }
  await audit({ actorId: actor.id, action: "settings.updated", targetType: "Setting", targetId: group, details: { keys: Object.keys(values) } });
  revalidatePath("/", "layout");
  return { ok: true, message: `Saved: ${Object.keys(values).map((key) => LABELS[key] ?? key).join(", ")}.` };
}
