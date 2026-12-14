import { randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";
import { assignmentRequirementMet, latestSubmissions } from "@/lib/assessments";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { sendTemplatedEmail } from "@/lib/email/send";
import { getCompletedLessonIds, getCourseOutline, progressSummary } from "@/lib/learning";
import { getSetting } from "@/lib/settings";
import { siteUrl } from "@/lib/utils";

/** Crockford-style alphabet without 0/O, 1/I/L and U, so IDs are easy to read aloud and type. */
const ID_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export function newCertificateId() {
  const block = () => Array.from({ length: 4 }, () => ID_ALPHABET[randomInt(ID_ALPHABET.length)]).join("");
  return `HYX-${block()}-${block()}`;
}

/** Accepts what people type ("hyx 7k3m 9qpd", "HYX-7K3M-9QPD") and returns the canonical form, or null. */
export function normaliseCertificateId(value: unknown) {
  const compact = String(value ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = compact.startsWith("HYX") ? compact.slice(3) : compact;
  if (body.length !== 8 || [...body].some((char) => !ID_ALPHABET.includes(char))) return null;
  return `HYX-${body.slice(0, 4)}-${body.slice(4)}`;
}

export type RequirementItem = { label: string; done: boolean; href?: string; detail?: string };

/** Everything a student must finish for the certificate, with their status on each. */
export async function certificateRequirements(userId: string, courseId: string) {
  const [outline, completed, quizzes, assignments, latest, passedQuizIds] = await Promise.all([
    getCourseOutline(courseId),
    getCompletedLessonIds(userId, courseId),
    db.quiz.findMany({ where: { courseId, isPublished: true, isRequired: true }, orderBy: [{ position: "asc" }], select: { id: true, slug: true, title: true } }),
    db.assignment.findMany({ where: { courseId, isPublished: true, OR: [{ isRequired: true }, { kind: "FINAL_PROJECT" }] }, orderBy: [{ position: "asc" }], select: { id: true, slug: true, title: true, kind: true } }),
    latestSubmissions(userId, courseId),
    db.quizAttempt.findMany({ where: { userId, passed: true, quiz: { courseId } }, select: { quizId: true }, distinct: ["quizId"] }),
  ]);
  const passed = new Set(passedQuizIds.map((row) => row.quizId));
  const lessons = progressSummary(outline, completed);
  const items: RequirementItem[] = [
    { label: "Complete every required lesson", done: lessons.total > 0 && lessons.done >= lessons.total, href: "/learn", detail: `${lessons.done} of ${lessons.total} done` },
    ...quizzes.map((quiz) => {
      const [name, topic] = quiz.title.split(/:\s*/, 2);
      return { label: `Pass the ${name ?? quiz.title}`, detail: topic, done: passed.has(quiz.id), href: `/learn/quizzes/${quiz.slug}` };
    }),
    ...assignments.map((assignment) => {
      const status = latest.get(assignment.id)?.status;
      const detail = !status ? "Not submitted" : status === "APPROVED" ? "Approved" : status === "CHANGES_REQUESTED" ? "Changes requested" : assignment.kind === "FINAL_PROJECT" ? "Waiting for review" : "Submitted";
      return { label: assignment.kind === "FINAL_PROJECT" ? "Get your final project approved" : `Submit "${assignment.title.replace(/^.*?:\s*/, "")}"`, done: assignmentRequirementMet(assignment.kind, status), href: `/learn/assignments/${assignment.slug}`, detail };
    }),
  ];
  return { items, eligible: items.every((item) => item.done), lessons };
}

/**
 * Issues the certificate once every requirement is met. Safe to call after any
 * progress event: it does nothing when the student is not eligible or already has one.
 */
export async function maybeIssueCertificate(userId: string, courseId: string) {
  const existing = await db.certificate.findUnique({ where: { userId_courseId: { userId, courseId } } });
  if (existing) return existing.revokedAt ? null : existing;
  const enrollment = await db.enrollment.findFirst({ where: { userId, courseId, status: "ACTIVE" } });
  if (!enrollment) return null;
  const { eligible } = await certificateRequirements(userId, courseId);
  if (!eligible) return null;

  const [user, course, signatory] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, email: true } }),
    db.course.findUniqueOrThrow({ where: { id: courseId }, select: { title: true } }),
    getSetting("certificate.signatory"),
  ]);
  const completedAt = new Date();
  let certificate = null;
  for (let attempt = 0; attempt < 5 && !certificate; attempt++) {
    try {
      certificate = await db.certificate.create({
        data: { publicId: newCertificateId(), userId, courseId, recipientName: user.name, courseTitle: course.title, completedAt, signatoryName: signatory.name, signatoryTitle: signatory.title },
      });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")) throw error;
      // Another request issued it first (unique userId+courseId), or a rare ID clash: re-check and retry.
      const raced = await db.certificate.findUnique({ where: { userId_courseId: { userId, courseId } } });
      if (raced) return raced;
    }
  }
  if (!certificate) throw new Error("Could not allocate a certificate ID");
  await db.enrollment.update({ where: { id: enrollment.id }, data: { completedAt } });
  await audit({ actorId: null, action: "certificate.issued", targetType: "Certificate", targetId: certificate.id, details: { publicId: certificate.publicId, userId } });
  await sendTemplatedEmail({
    template: "certificate_issued", to: user.email, userId, dedupeKey: `certificate_issued:${certificate.id}`,
    variables: { name: user.name.split(" ")[0] ?? user.name, courseTitle: course.title, certificateId: certificate.publicId, certificateUrl: siteUrl("/certificate"), verifyUrl: siteUrl(`/verify/${certificate.publicId}`) },
  });
  return certificate;
}
