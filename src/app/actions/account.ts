"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/guards";
import type { FormState } from "@/app/actions/auth";

const profileSchema = z.object({ name: z.string().trim().min(2, "Enter your full name.").max(100) });

export async function updateProfileAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in again." };
  const parsed = profileSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Enter your full name.";
    return { ok: false, message, fieldErrors: { name: message } };
  }
  await db.user.update({ where: { id: user.id }, data: { name: parsed.data.name } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved. Certificates use the name shown here." };
}
