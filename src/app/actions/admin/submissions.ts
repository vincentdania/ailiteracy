"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AdminActionState } from "@/app/actions/admin/users";
import { audit } from "@/lib/audit";
import { maybeIssueCertificate } from "@/lib/certificates";
import { db } from "@/lib/db";
import { sendTemplatedEmail } from "@/lib/email/send";
import { assertPermission } from "@/lib/guards";
import { siteUrl } from "@/lib/utils";

const reviewSchema = z.object({
  submissionId: z.string().min(1).max(40),
  decision: z.enum(["APPROVED", "CHANGES_REQUESTED"]),
  feedback: z.string().trim().max(5000),
}).refine((value) => value.decision === "APPROVED" || value.feedback.length >= 10, { message: "Explain what needs to change (at least a sentence).", path: ["feedback"] });

export async function reviewSubmissionAction(_previous: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const reviewer = await assertPermission("submissions.review");
  const parsed = reviewSchema.safeParse({ submissionId: formData.get("submissionId"), decision: formData.get("decision"), feedback: formData.get("feedback") ?? "" });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  const { submissionId, decision, feedback } = parsed.data;

  const submission = await db.submission.findUnique({ where: { id: submissionId }, include: { assignment: { include: { course: { select: { title: true } } } }, user: { select: { id: true, name: true, email: true } } } });
  if (!submission) return { ok: false, message: "That submission no longer exists." };
  const newer = await db.submission.findFirst({ where: { assignmentId: submission.assignmentId, userId: submission.userId, createdAt: { gt: submission.createdAt } }, select: { id: true } });
  if (newer) return { ok: false, message: "The student has sent a newer version. Review that one instead." };

  await db.submission.update({ where: { id: submission.id }, data: { status: decision, feedback: feedback || null, reviewedById: reviewer.id, reviewedAt: new Date() } });
  await audit({ actorId: reviewer.id, action: "submission.reviewed", targetType: "Submission", targetId: submission.id, details: { decision, assignment: submission.assignment.slug, studentId: submission.userId } });

  const { assignment, user } = submission;
  const firstName = user.name.split(" ")[0] ?? user.name;
  const submissionUrl = siteUrl(`/learn/assignments/${assignment.slug}`);
  const dedupeKey = `review:${submission.id}:${decision}`;
  if (assignment.kind === "FINAL_PROJECT") {
    if (decision === "APPROVED") await sendTemplatedEmail({ template: "final_project_approved", to: user.email, userId: user.id, dedupeKey, variables: { name: firstName, courseTitle: assignment.course.title, feedback, dashboardUrl: siteUrl("/dashboard") } });
    else await sendTemplatedEmail({ template: "final_project_changes", to: user.email, userId: user.id, dedupeKey, variables: { name: firstName, feedback, submissionUrl } });
  } else {
    await sendTemplatedEmail({ template: "assignment_feedback", to: user.email, userId: user.id, dedupeKey, variables: { name: firstName, assignmentTitle: assignment.title, decision: decision === "APPROVED" ? "approved" : "changes requested", feedback, submissionUrl } });
  }

  const certificate = decision === "APPROVED" ? await maybeIssueCertificate(user.id, assignment.courseId) : null;
  revalidatePath("/admin/submissions");
  revalidatePath(`/admin/submissions/${submission.id}`);
  return { ok: true, message: decision === "APPROVED" ? `Approved and ${user.name} has been emailed.${certificate ? ` Certificate ${certificate.publicId} issued.` : ""}` : `Sent back for changes. ${user.name} has been emailed.` };
}
