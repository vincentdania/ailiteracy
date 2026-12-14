/**
 * Reads the course content from content/course/ so it can be seeded and checked in tests.
 *
 * content/course/
 *   week-1/
 *     01-some-lesson.md     lesson: front matter { title, summary, minutes, required? } + Markdown body
 *     quiz.md               quiz: front matter { slug, title, passPercent, maxAttempts, questions[] } + description
 *     assignment.md         practical assignment: front matter { slug, title, required? } + brief
 *   final-project.md        the final project brief (kind FINAL_PROJECT)
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";

export const CONTENT_DIR = path.join(process.cwd(), "content", "course");

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const lessonSchema = z.object({
  title: z.string().min(3).max(140),
  summary: z.string().min(10).max(300),
  minutes: z.number().int().min(3).max(120),
  required: z.boolean().default(true),
});

const quizSchema = z.object({
  slug: z.string().regex(slugPattern),
  title: z.string().min(3).max(140),
  passPercent: z.number().int().min(1).max(100).default(70),
  maxAttempts: z.number().int().min(1).max(20).nullable().default(3),
  required: z.boolean().default(true),
  questions: z.array(z.object({
    prompt: z.string().min(5),
    explanation: z.string().min(5),
    options: z.array(z.object({ text: z.string().min(1), correct: z.boolean().default(false) })).min(2).max(6),
  })).min(3),
});

const assignmentSchema = z.object({
  slug: z.string().regex(slugPattern),
  title: z.string().min(3).max(140),
  required: z.boolean().default(true),
  allowText: z.boolean().default(true),
  allowLinks: z.boolean().default(true),
  allowFiles: z.boolean().default(true),
  maxFiles: z.number().int().min(0).max(10).default(5),
});

export type LessonContent = z.infer<typeof lessonSchema> & { slug: string; body: string; position: number; file: string };
export type QuizContent = z.infer<typeof quizSchema> & { description: string; file: string };
export type AssignmentContent = z.infer<typeof assignmentSchema> & { kind: "PRACTICAL" | "FINAL_PROJECT"; instructions: string; file: string };
export type WeekContent = { weekNumber: number; lessons: LessonContent[]; quiz: QuizContent | null; assignment: AssignmentContent | null };

function parse<T extends z.ZodTypeAny>(file: string, schema: T) {
  const raw = readFileSync(file, "utf8");
  const { data, content } = matter(raw);
  const result = schema.safeParse(data);
  if (!result.success) throw new Error(`${path.relative(process.cwd(), file)}: ${result.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`).join("; ")}`);
  return { data: result.data as z.infer<T>, body: content.trim() };
}

export function loadCourseContent(dir = CONTENT_DIR): { weeks: WeekContent[]; finalProject: AssignmentContent | null } {
  const weeks: WeekContent[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const match = /^week-(\d+)$/.exec(entry.name);
    if (!entry.isDirectory() || !match) continue;
    const weekDir = path.join(dir, entry.name);
    const lessons = readdirSync(weekDir)
      .filter((name) => /^\d{2}-[a-z0-9-]+\.md$/.test(name))
      .sort()
      .map((name, index) => {
        const file = path.join(weekDir, name);
        const { data, body } = parse(file, lessonSchema);
        return { ...data, slug: name.replace(/^\d{2}-/, "").replace(/\.md$/, ""), body, position: index + 1, file };
      });
    const quizFile = path.join(weekDir, "quiz.md");
    const assignmentFile = path.join(weekDir, "assignment.md");
    let quiz: QuizContent | null = null;
    if (existsSync(quizFile)) {
      const { data, body } = parse(quizFile, quizSchema);
      data.questions.forEach((question, index) => {
        const correct = question.options.filter((option) => option.correct).length;
        if (correct !== 1) throw new Error(`${quizFile}: question ${index + 1} needs exactly one correct option, has ${correct}`);
      });
      quiz = { ...data, description: body, file: quizFile };
    }
    let assignment: AssignmentContent | null = null;
    if (existsSync(assignmentFile)) {
      const { data, body } = parse(assignmentFile, assignmentSchema);
      assignment = { ...data, kind: "PRACTICAL", instructions: body, file: assignmentFile };
    }
    weeks.push({ weekNumber: Number(match[1]), lessons, quiz, assignment });
  }
  weeks.sort((a, b) => a.weekNumber - b.weekNumber);

  const finalFile = path.join(dir, "final-project.md");
  let finalProject: AssignmentContent | null = null;
  if (existsSync(finalFile)) {
    const { data, body } = parse(finalFile, assignmentSchema);
    finalProject = { ...data, kind: "FINAL_PROJECT", instructions: body, file: finalFile };
  }

  const slugs = weeks.flatMap((week) => week.lessons.map((lesson) => lesson.slug));
  const duplicate = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
  if (duplicate) throw new Error(`Duplicate lesson slug: ${duplicate}`);
  return { weeks, finalProject };
}
