/**
 * Creates the flagship course, its four weeks and the lessons, quizzes and
 * assignments from content/course/ when they are missing.
 * Safe to run on every deploy: by default it never overwrites content an admin has edited.
 * SEED_CONTENT=sync overwrites lessons, quizzes and assignments from the files
 * (quiz questions are replaced only while nobody has attempted the quiz).
 */
import { PrismaClient } from "@prisma/client";
import { loadCourseContent } from "./content";

const db = new PrismaClient();

const COURSE = {
  slug: "personal-ai-agents-masterclass",
  title: "Personal AI Agents Masterclass",
  tagline: "Build, customise and deploy AI agents that work for you.",
  description: "A practical course for professionals, entrepreneurs, business owners and students. Deploy Hermes Agent, personalise it, give it skills and put it to work on real tasks.",
  priceKobo: 2_000_000,
};

const WEEKS = [
  { weekNumber: 1, title: "Deploy Your Personal AI Agent", summary: "Understand personal AI agents and Hermes Agent, prepare your environment, install and deploy Hermes, connect an AI model (including OpenRouter keys and ChatGPT or Claude subscriptions) and fix common installation problems.", outcome: "You have deployed and tested a working Hermes Agent." },
  { weekNumber: 2, title: "Personalise Your AI Agent", summary: "Set your agent's identity, personal instructions, preferences and behaviour, give it useful memory and context, connect communication channels and set permissions.", outcome: "You have a personalised AI assistant configured to understand your needs." },
  { weekNumber: 3, title: "Discover and Build AI Skills", summary: "Learn what skills are and how SKILL.md files work, find, evaluate and install skills, customise them, write your own from scratch and keep untrusted instructions out.", outcome: "You can discover, install, modify and create useful skills for your agent." },
  { weekNumber: 4, title: "Put Your Agent to Work", summary: "Connect tools and integrations, build multi-step workflows with human approvals, choose where your agent runs (your PC, a server or Hermes Cloud), automate repetitive tasks, test them and assemble your personal AI operating system.", outcome: "You can demonstrate a personal AI agent completing practical tasks." },
];

async function main() {
  const course = await db.course.upsert({ where: { slug: COURSE.slug }, update: {}, create: { ...COURSE, isPublished: true } });
  for (const [index, week] of WEEKS.entries()) {
    const existing = await db.module.findFirst({ where: { courseId: course.id, weekNumber: week.weekNumber } });
    if (!existing) await db.module.create({ data: { ...week, courseId: course.id, position: index + 1 } });
    else if (process.env.SEED_CONTENT === "sync") await db.module.update({ where: { id: existing.id }, data: { title: week.title, summary: week.summary, outcome: week.outcome } });
  }

  await seedContent(course.id);

  const bootstrap = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  if (bootstrap) {
    const user = await db.user.findUnique({ where: { email: bootstrap } });
    if (user && user.role !== "ADMIN") {
      await db.user.update({ where: { id: user.id }, data: { role: "ADMIN", sessionVersion: { increment: 1 } } });
      await db.auditLog.create({ data: { action: "user.role_changed", targetType: "User", targetId: user.id, details: { from: user.role, to: "ADMIN", via: "ADMIN_BOOTSTRAP_EMAIL" } } });
      console.info(`Promoted ${bootstrap} to admin.`);
    } else if (!user) {
      console.info(`ADMIN_BOOTSTRAP_EMAIL is set but no account exists yet for it. Sign up, confirm the email, then run the seed again.`);
    }
  }
  console.info(`Seeded "${course.title}" with ${WEEKS.length} weeks.`);
}

async function seedContent(courseId: string) {
  const sync = process.env.SEED_CONTENT === "sync";
  const { weeks, finalProject } = loadCourseContent();
  const counts = { lessons: 0, quizzes: 0, assignments: 0, skipped: 0 };
  for (const week of weeks) {
    const weekModule = await db.module.findFirst({ where: { courseId, weekNumber: week.weekNumber } });
    if (!weekModule) throw new Error(`No module for week ${week.weekNumber}`);
    let addedToWeek = false;
    for (const lesson of week.lessons) {
      const data = { title: lesson.title, summary: lesson.summary, body: lesson.body, estimatedMinutes: lesson.minutes, isRequired: lesson.required, position: lesson.position, moduleId: weekModule.id };
      const existing = await db.lesson.findUnique({ where: { courseId_slug: { courseId, slug: lesson.slug } } });
      if (!existing) { await db.lesson.create({ data: { ...data, courseId, slug: lesson.slug } }); counts.lessons++; addedToWeek = true; }
      else if (sync) { await db.lesson.update({ where: { id: existing.id }, data }); counts.lessons++; }
      else counts.skipped++;
    }
    // A new lesson file shifts the numbering of the ones after it. Keep the order of
    // existing lessons in step with the files, without touching their (possibly edited) text.
    if (addedToWeek && !sync) {
      for (const lesson of week.lessons) {
        await db.lesson.updateMany({ where: { courseId, slug: lesson.slug, moduleId: weekModule.id }, data: { position: lesson.position } });
      }
    }
    if (week.quiz) {
      const { quiz } = week;
      const data = { title: quiz.title, description: quiz.description, passPercent: quiz.passPercent, maxAttempts: quiz.maxAttempts, isRequired: quiz.required, moduleId: weekModule.id, position: week.weekNumber };
      const questions = quiz.questions.map((question, index) => ({
        prompt: question.prompt, explanation: question.explanation, position: index + 1,
        options: { create: question.options.map((option, optionIndex) => ({ text: option.text, isCorrect: option.correct, position: optionIndex + 1 })) },
      }));
      const existing = await db.quiz.findUnique({ where: { courseId_slug: { courseId, slug: quiz.slug } }, include: { _count: { select: { attempts: true } } } });
      if (!existing) {
        await db.quiz.create({ data: { ...data, courseId, slug: quiz.slug, questions: { create: questions } } });
        counts.quizzes++;
      } else if (sync) {
        await db.$transaction(async (tx) => {
          await tx.quiz.update({ where: { id: existing.id }, data });
          if (existing._count.attempts === 0) {
            await tx.quizQuestion.deleteMany({ where: { quizId: existing.id } });
            for (const question of questions) await tx.quizQuestion.create({ data: { ...question, quizId: existing.id } });
          } else {
            console.warn(`Quiz ${quiz.slug} has attempts; kept its questions. Edit them in the admin instead.`);
          }
        });
        counts.quizzes++;
      } else counts.skipped++;
    }
    for (const assignment of week.assignment ? [{ ...week.assignment, moduleId: weekModule.id, position: week.weekNumber }] : []) counts[await upsertAssignment(courseId, assignment, sync) ? "assignments" : "skipped"]++;
  }
  if (finalProject) {
    const lastModule = await db.module.findFirst({ where: { courseId }, orderBy: { position: "desc" } });
    counts[await upsertAssignment(courseId, { ...finalProject, moduleId: lastModule?.id ?? null, position: 99 }, sync) ? "assignments" : "skipped"]++;
  }
  console.info(`Content: ${counts.lessons} lessons, ${counts.quizzes} quizzes and ${counts.assignments} assignments ${sync ? "synced" : "created"}; ${counts.skipped} already present${sync ? "" : " (left unchanged; SEED_CONTENT=sync overwrites them)"}.`);
}

async function upsertAssignment(courseId: string, assignment: ReturnType<typeof loadCourseContent>["finalProject"] & {} & { moduleId: string | null; position: number }, sync: boolean) {
  const data = {
    title: assignment.title, instructions: assignment.instructions, kind: assignment.kind, isRequired: assignment.required,
    allowText: assignment.allowText, allowLinks: assignment.allowLinks, allowFiles: assignment.allowFiles, maxFiles: assignment.maxFiles,
    moduleId: assignment.moduleId, position: assignment.position,
  };
  const existing = await db.assignment.findUnique({ where: { courseId_slug: { courseId, slug: assignment.slug } } });
  if (!existing) { await db.assignment.create({ data: { ...data, courseId, slug: assignment.slug } }); return true; }
  if (sync) { await db.assignment.update({ where: { id: existing.id }, data }); return true; }
  return false;
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
