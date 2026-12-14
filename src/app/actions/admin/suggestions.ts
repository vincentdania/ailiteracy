"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AdminActionState } from "@/app/actions/admin/users";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { assertPermission } from "@/lib/guards";

const schema = z.object({
  id: z.string().min(1).max(40),
  status: z.enum(["NEW", "REVIEWED", "PLANNED", "ADDRESSED"]),
  response: z.string().trim().max(2000),
  internalNote: z.string().trim().max(2000),
  liveClassId: z.string().max(40).optional(),
  duplicateOfId: z.string().max(40).optional(),
  visibility: z.enum(["public", "hidden"]).optional(),
});

/** Staff triage: status, a public reply, the class that covered it, duplicates and moderation. */
export async function updateSuggestionAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const actor = await assertPermission("suggestions.manage");
  const parsed = schema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
    response: formData.get("response") ?? "",
    internalNote: formData.get("internalNote") ?? "",
    liveClassId: formData.get("liveClassId") || undefined,
    duplicateOfId: formData.get("duplicateOfId") || undefined,
    visibility: formData.get("visibility") || undefined,
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  const input = parsed.data;
  const suggestion = await db.suggestion.findUnique({ where: { id: input.id } });
  if (!suggestion) return { ok: false, message: "That suggestion no longer exists." };
  if (input.duplicateOfId === suggestion.id) return { ok: false, message: "A suggestion can't be a duplicate of itself." };
  const [liveClass, original] = await Promise.all([
    input.liveClassId ? db.liveClass.findFirst({ where: { id: input.liveClassId, courseId: suggestion.courseId }, select: { id: true } }) : null,
    input.duplicateOfId ? db.suggestion.findFirst({ where: { id: input.duplicateOfId, courseId: suggestion.courseId, duplicateOfId: null }, select: { id: true } }) : null,
  ]);
  if (input.duplicateOfId && !original) return { ok: false, message: "Choose an original suggestion that isn't itself a duplicate." };
  // Private feedback stays private; moderation can only hide public items.
  const isPublic = suggestion.type === "FEEDBACK" ? false : input.visibility !== "hidden";
  const responseChanged = (suggestion.response ?? "") !== input.response;
  await db.suggestion.update({
    where: { id: suggestion.id },
    data: {
      status: input.status,
      response: input.response || null,
      respondedAt: responseChanged ? (input.response ? new Date() : null) : suggestion.respondedAt,
      internalNote: input.internalNote || null,
      liveClassId: liveClass?.id ?? null,
      duplicateOfId: original?.id ?? null,
      isPublic,
    },
  });
  await audit({ actorId: actor.id, action: "suggestion.updated", targetType: "Suggestion", targetId: suggestion.id, details: { status: input.status, responded: Boolean(input.response), liveClassId: liveClass?.id ?? null, duplicateOfId: original?.id ?? null, hidden: suggestion.type !== "FEEDBACK" && !isPublic } });
  revalidatePath("/admin/suggestions");
  revalidatePath(`/admin/suggestions/${suggestion.id}`);
  revalidatePath("/community");
  return { ok: true, message: "Saved. Students see the status and reply on the board." };
}
