/**
 * Creates the flagship course and its four-week structure if they are missing.
 * Safe to run on every deploy: it never overwrites content an admin has edited.
 * Lessons, quizzes and assignments are added by later content seeds.
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const COURSE = {
  slug: "personal-ai-agents-masterclass",
  title: "Personal AI Agents Masterclass",
  tagline: "Build, customise and deploy AI agents that work for you.",
  description: "A practical course for professionals, entrepreneurs, business owners and students. Deploy Hermes Agent, personalise it, give it skills and put it to work on real tasks.",
  priceKobo: 2_000_000,
};

const WEEKS = [
  { weekNumber: 1, title: "Deploy Your Personal AI Agent", summary: "Understand personal AI agents and Hermes Agent, prepare your environment, install and deploy Hermes, connect an AI model and fix common installation problems.", outcome: "You have deployed and tested a working Hermes Agent." },
  { weekNumber: 2, title: "Personalise Your AI Agent", summary: "Set your agent's identity, personal instructions, preferences and behaviour, give it useful memory and context, connect communication channels and set permissions.", outcome: "You have a personalised AI assistant configured to understand your needs." },
  { weekNumber: 3, title: "Discover and Build AI Skills", summary: "Learn what skills are and how SKILL.md files work, find, evaluate and install skills, customise them, write your own from scratch and keep untrusted instructions out.", outcome: "You can discover, install, modify and create useful skills for your agent." },
  { weekNumber: 4, title: "Put Your Agent to Work", summary: "Connect tools and integrations, build multi-step workflows with human approvals, automate repetitive tasks, test them and assemble your personal AI operating system.", outcome: "You can demonstrate a personal AI agent completing practical tasks." },
];

async function main() {
  const course = await db.course.upsert({ where: { slug: COURSE.slug }, update: {}, create: { ...COURSE, isPublished: true } });
  for (const [index, week] of WEEKS.entries()) {
    const existing = await db.module.findFirst({ where: { courseId: course.id, weekNumber: week.weekNumber } });
    if (!existing) await db.module.create({ data: { ...week, courseId: course.id, position: index + 1 } });
  }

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

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
