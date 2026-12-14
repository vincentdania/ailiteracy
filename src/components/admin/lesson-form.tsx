import type { Lesson } from "@prisma/client";
import { saveLessonAction } from "@/app/actions/admin/content";
import { ActionForm } from "@/components/admin/action-form";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/ui/field";

export function LessonForm({ lesson, modules, defaultModuleId, nextPosition }: { lesson?: Lesson; modules: { id: string; weekNumber: number | null; title: string }[]; defaultModuleId?: string; nextPosition?: number }) {
  return <ActionForm action={saveLessonAction} submitLabel={lesson ? "Save lesson" : "Create lesson"} pendingText="Saving…">
    {lesson && <input type="hidden" name="id" value={lesson.id} />}
    <TextField label="Title" name="title" required maxLength={160} defaultValue={lesson?.title} />
    <div className="grid gap-3 sm:grid-cols-[1fr_8rem_8rem]">
      <SelectField label="Week" name="moduleId" required defaultValue={lesson?.moduleId ?? defaultModuleId ?? modules[0]?.id}>{modules.map((item) => <option key={item.id} value={item.id}>Week {item.weekNumber}: {item.title}</option>)}</SelectField>
      <TextField label="Order in week" name="position" type="number" min={1} max={999} required defaultValue={lesson?.position ?? nextPosition ?? 1} />
      <TextField label="Minutes" name="estimatedMinutes" type="number" min={1} max={240} required defaultValue={lesson?.estimatedMinutes ?? 15} />
    </div>
    <TextField label="Web address" name="slug" required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={lesson?.slug} hint="Lower-case words joined by hyphens, e.g. connect-telegram. Changing it breaks old links to the lesson." />
    <TextAreaField label="Summary" name="summary" rows={2} maxLength={400} defaultValue={lesson?.summary} hint="One or two sentences shown in the course outline." />
    <MarkdownEditor name="body" label="Lesson (Markdown)" defaultValue={lesson?.body} maxLength={200_000} hint="Headings (##), lists, **bold**, [links](https://…), code blocks and callouts such as > **Tip:** … are supported. Images must be https links." />
    <div className="flex flex-wrap gap-6">
      <CheckboxField label="Visible to students" name="isPublished" defaultChecked={lesson?.isPublished ?? false} />
      <CheckboxField label="Required for the certificate" name="isRequired" defaultChecked={lesson?.isRequired ?? true} />
    </div>
  </ActionForm>;
}
