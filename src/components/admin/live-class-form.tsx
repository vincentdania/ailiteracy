import type { LiveClass } from "@prisma/client";
import { saveLiveClassAction } from "@/app/actions/admin/live-classes";
import { ActionForm } from "@/components/admin/action-form";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import type { SettingValue } from "@/lib/settings";
import { dateToWatInput } from "@/lib/time";

type Defaults = SettingValue<"liveClass.defaults">;

/** The schedule/edit form. Times are typed in WAT and stored in UTC. */
export function LiveClassForm({ liveClass, modules, defaults }: { liveClass?: LiveClass; modules: { id: string; weekNumber: number | null; title: string }[]; defaults: Defaults }) {
  return <ActionForm action={saveLiveClassAction} submitLabel={liveClass ? "Save changes" : "Save class"} pendingText="Saving…">
    {liveClass && <input type="hidden" name="id" value={liveClass.id} />}
    <TextField label="Title" name="title" required maxLength={140} defaultValue={liveClass?.title} placeholder="Week 1 live: install Hermes together" />
    <div className="grid gap-3 sm:grid-cols-3">
      <TextField label="Date and start time (WAT)" name="startsAt" type="datetime-local" required defaultValue={liveClass ? dateToWatInput(liveClass.startsAt) : undefined} />
      <TextField label="Length (minutes)" name="durationMinutes" type="number" min={15} max={240} step={5} required defaultValue={liveClass?.durationMinutes ?? defaults.durationMinutes} />
      <SelectField label="Week (optional)" name="moduleId" defaultValue={liveClass?.moduleId ?? ""}><option value="">Not tied to a week</option>{modules.map((item) => <option key={item.id} value={item.id}>Week {item.weekNumber}: {item.title}</option>)}</SelectField>
    </div>
    <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
      <SelectField label="Platform" name="platform" defaultValue={liveClass?.platform ?? defaults.platform}><option value="GOOGLE_MEET">Google Meet</option><option value="ZOOM">Zoom</option></SelectField>
      <TextField label="Meeting link" name="meetingUrl" type="url" required maxLength={500} defaultValue={liveClass?.meetingUrl ?? defaults.meetingUrl} placeholder="https://meet.google.com/abc-defg-hij" hint="Only enrolled students see it, from 15 minutes before the start. It is also in the calendar invite." />
    </div>
    <TextAreaField label="What the class covers" name="description" rows={4} maxLength={3000} defaultValue={liveClass?.description} />
    <TextAreaField label="Before you join (optional)" name="instructions" rows={3} maxLength={1000} defaultValue={liveClass?.instructions ?? defaults.instructions} hint="For example: have Hermes installed and your Telegram bot open." />
    <SelectField label="Visibility" name="status" defaultValue={liveClass?.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT"} className="max-w-xs" hint="Published classes appear to students and get an email reminder."><option value="DRAFT">Draft (only staff can see it)</option><option value="PUBLISHED">Published</option></SelectField>
  </ActionForm>;
}
