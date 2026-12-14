"use server";

import { redirect } from "next/navigation";
import { getFlagshipCourse } from "@/lib/course";
import { requireUser } from "@/lib/guards";
import { startCheckout } from "@/lib/payments/orders";
import { normaliseCode } from "@/lib/pricing";
import { enforceRateLimit } from "@/lib/redis";

export async function startCheckoutAction(formData: FormData) {
  const user = await requireUser("/checkout");
  const code = normaliseCode(String(formData.get("code") ?? "")).slice(0, 40);
  const back = (message: string) => redirect(`/checkout?${new URLSearchParams({ ...(code ? { code } : {}), error: message })}`);
  const limit = await enforceRateLimit(`checkout:${user.id}`, 10, 10 * 60);
  if (!limit.allowed) back("Too many payment attempts. Please wait a few minutes and try again.");
  const course = await getFlagshipCourse();
  if (!course) back("The course is not open for enrolment yet.");
  const result = await startCheckout(user, course!.id, code || null);
  if (result.kind === "enrolled") redirect("/dashboard");
  if (result.kind === "error") back(result.message);
  if (result.kind === "redirect") redirect(result.url);
}
