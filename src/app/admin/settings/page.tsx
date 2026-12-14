import type { Metadata } from "next";
import { saveSettingsAction } from "@/app/actions/admin/settings";
import { ActionForm } from "@/components/admin/action-form";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { requirePermission } from "@/lib/guards";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  await requirePermission("settings.manage", "/admin/settings");
  const s = await getSettings(["community.telegramUrl", "community.message", "liveClass.defaults", "email.notifications", "support.email", "site.announcement", "refund.policy", "instructor.profile", "certificate.signatory"] as const);
  const defaults = s["liveClass.defaults"];
  const notices = s["email.notifications"];
  const instructor = s["instructor.profile"];
  const card = (id: string, title: string, description: string, group: string, children: React.ReactNode) => <section className="card grid gap-3 p-5 sm:p-6" aria-labelledby={id}>
    <div className="grid gap-1"><h2 id={id} className="font-display text-lg font-semibold">{title}</h2><p className="text-sm text-muted">{description}</p></div>
    <ActionForm action={saveSettingsAction} submitLabel="Save" pendingText="Saving…"><input type="hidden" name="group" value={group} />{children}</ActionForm>
  </section>;
  return <div className="grid max-w-3xl gap-6">
    <PageHeader title="Settings" description="Changes apply straight away and are recorded in the audit log." />
    {card("community", "Telegram community", "Shown on the dashboard and community page, and sent to new students in the welcome emails. Leave the link empty to hide it.", "community", <>
      <TextField label="Telegram invite link" name="telegramUrl" type="url" defaultValue={s["community.telegramUrl"]} placeholder="https://t.me/+…" />
      <TextAreaField label="Message to students" name="communityMessage" rows={3} maxLength={600} defaultValue={s["community.message"]} />
    </>)}
    {card("live", "Live classes and reminders", "Defaults for new classes, and the automatic emails.", "liveClasses", <>
      <div className="grid gap-3 sm:grid-cols-3">
        <SelectField label="Default platform" name="platform" defaultValue={defaults.platform}><option value="GOOGLE_MEET">Google Meet</option><option value="ZOOM">Zoom</option></SelectField>
        <TextField label="Default length (minutes)" name="durationMinutes" type="number" min={15} max={240} step={5} defaultValue={defaults.durationMinutes} />
        <TextField label="Reminder (hours before)" name="reminderHoursBefore" type="number" min={1} max={72} defaultValue={notices.reminderHoursBefore} />
      </div>
      <TextField label="Default meeting link (optional)" name="meetingUrl" type="url" defaultValue={defaults.meetingUrl} hint="Useful if you reuse one recurring Zoom or Meet link." />
      <TextAreaField label="Default 'before you join' note" name="instructions" rows={2} maxLength={1000} defaultValue={defaults.instructions} />
      <CheckboxField label="Email students a reminder before each class" name="liveClassReminders" defaultChecked={notices.liveClassReminders} />
      <CheckboxField label="Email students when a recording is added" name="recordingAvailable" defaultChecked={notices.recordingAvailable} />
    </>)}
    {card("site", "Site", "Contact address, an optional banner, and the refund policy shown on the homepage and checkout.", "site", <>
      <TextField label="Support email" name="supportEmail" type="email" required defaultValue={s["support.email"]} />
      <TextField label="Announcement banner (optional)" name="announcement" maxLength={240} defaultValue={s["site.announcement"]} />
      <TextAreaField label="Refund policy" name="refundPolicy" rows={3} maxLength={600} defaultValue={s["refund.policy"]} />
    </>)}
    {card("instructor", "Instructor section", "Hidden until you add real details. Only publish information you can stand behind.", "instructor", <>
      <div className="grid gap-3 sm:grid-cols-2"><TextField label="Name" name="name" maxLength={120} defaultValue={instructor.name} /><TextField label="Title" name="title" maxLength={160} defaultValue={instructor.title} /></div>
      <TextAreaField label="Bio" name="bio" rows={4} maxLength={2000} defaultValue={instructor.bio} />
      <TextField label="Photo URL (optional)" name="photoUrl" type="url" defaultValue={instructor.photoUrl} />
      <CheckboxField label="Show the instructor section on the homepage" name="show" defaultChecked={instructor.show} />
    </>)}
    {card("certificate", "Certificate signatory", "Printed on certificates issued from now on. Certificates already issued keep the name they were issued with.", "certificate", <>
      <div className="grid gap-3 sm:grid-cols-2"><TextField label="Name" name="signatoryName" required maxLength={120} defaultValue={s["certificate.signatory"].name} /><TextField label="Title" name="signatoryTitle" required maxLength={160} defaultValue={s["certificate.signatory"].title} /></div>
    </>)}
  </div>;
}
