import { expect, test } from "@playwright/test";
import { createAccount, db, signIn } from "./db";

const COURSE_SLUG = "personal-ai-agents-masterclass";

async function enrolledStudent() {
  const course = await db.course.findUniqueOrThrow({ where: { slug: COURSE_SLUG } });
  const student = await createAccount("STUDENT");
  await db.enrollment.create({ data: { userId: student.id, courseId: course.id } });
  return { course, student };
}

test.describe("course work", () => {
  test("a student passes a weekly quiz", async ({ page }) => {
    const { course, student } = await enrolledStudent();
    const quiz = await db.quiz.findFirstOrThrow({ where: { courseId: course.id, slug: "week-1-quiz" }, include: { questions: { orderBy: { position: "asc" }, include: { options: true } } } });
    await signIn(page, student.email);
    await page.waitForURL(/dashboard/);
    await page.goto(`/learn/quizzes/${quiz.slug}`);
    for (const question of quiz.questions) {
      const correct = question.options.find((option) => option.isCorrect)!;
      await page.locator(`input[name="q_${question.id}"][value="${correct.id}"]`).check();
    }
    await page.getByRole("button", { name: "Submit answers" }).click();
    await expect(page.getByText("Passed: 100%")).toBeVisible();
    await expect.poll(() => db.quizAttempt.count({ where: { userId: student.id, passed: true } })).toBe(1);
  });

  test("a student uploads an assignment and blocks fake files", async ({ page }) => {
    const { student } = await enrolledStudent();
    await signIn(page, student.email);
    await page.waitForURL(/dashboard/);
    await page.goto("/learn/assignments/week-1-deploy-and-test");
    await page.getByLabel("Your write-up").fill("Hermes is installed and replied to my test message.");
    await page.locator("#files").setInputFiles({ name: "screenshot.png", mimeType: "image/png", buffer: Buffer.from("not really a png") });
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(page.getByText(/does not look like a real PNG/)).toBeVisible();

    await page.getByLabel("Your write-up").fill("Hermes is installed and replied to my test message.");
    await page.locator("#files").setInputFiles({ name: "notes.md", mimeType: "text/markdown", buffer: Buffer.from("# Test log\nIt worked.") });
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Your submissions" })).toBeVisible();
    await expect(page.getByRole("link", { name: "notes.md" })).toBeVisible();
  });

  test("final project approval issues a certificate that anyone can verify", async ({ page, browser, request }) => {
    const { course, student } = await enrolledStudent();
    // Everything except the final project is already done.
    const lessons = await db.lesson.findMany({ where: { courseId: course.id, isPublished: true } });
    await db.lessonProgress.createMany({ data: lessons.map((lesson) => ({ userId: student.id, lessonId: lesson.id, completedAt: new Date() })) });
    for (const quiz of await db.quiz.findMany({ where: { courseId: course.id } })) await db.quizAttempt.create({ data: { userId: student.id, quizId: quiz.id, scorePercent: 100, passed: true, correctCount: 8, totalCount: 8, answers: {} } });
    for (const assignment of await db.assignment.findMany({ where: { courseId: course.id, kind: "PRACTICAL" } })) await db.submission.create({ data: { userId: student.id, assignmentId: assignment.id, text: "done" } });

    await signIn(page, student.email);
    await page.waitForURL(/dashboard/);
    await page.goto("/learn/assignments/final-project");
    await page.getByLabel("Your write-up").fill("My personal AI operating system: a morning briefing and a weekly report skill.");
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Your submissions" })).toBeVisible();
    await page.goto("/certificate");
    await expect(page.getByText("Get your final project approved")).toBeVisible();

    const admin = await createAccount("ADMIN");
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await signIn(adminPage, admin.email);
    await adminPage.waitForURL(/dashboard|admin/);
    const submission = await db.submission.findFirstOrThrow({ where: { userId: student.id, assignment: { kind: "FINAL_PROJECT" } } });
    await adminPage.goto(`/admin/submissions/${submission.id}`);
    await adminPage.getByLabel("Approve").check();
    await adminPage.getByLabel("Feedback to the student").fill("Clear, safe and useful. Well done.");
    await adminPage.getByRole("button", { name: "Save review" }).click();
    await expect.poll(() => db.certificate.count({ where: { userId: student.id } })).toBe(1);
    await adminContext.close();

    const certificate = await db.certificate.findFirstOrThrow({ where: { userId: student.id } });
    await page.goto("/certificate");
    await expect(page.getByText(certificate.publicId).first()).toBeVisible();
    const pdf = await page.request.get(`/api/certificates/${certificate.publicId}/pdf`);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toContain("application/pdf");
    expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");

    // Signed-out visitors can't download it, but anyone can verify it.
    expect((await request.get(`/api/certificates/${certificate.publicId}/pdf`, { maxRedirects: 0 })).status()).toBeGreaterThanOrEqual(300);
    const visitor = await browser.newContext();
    const visitorPage = await visitor.newPage();
    await visitorPage.goto("/verify");
    await visitorPage.getByLabel("Certificate ID").fill(certificate.publicId.toLowerCase().replaceAll("-", " "));
    await visitorPage.getByRole("button", { name: "Verify" }).click();
    await expect(visitorPage.getByRole("heading", { name: "This certificate is genuine" })).toBeVisible();
    await expect(visitorPage.getByText(student.name)).toBeVisible();
    await visitorPage.goto("/verify/HYX-2222-2222");
    await expect(visitorPage.getByRole("heading", { name: "No certificate found" })).toBeVisible();
    await visitor.close();
  });

  test("only enrolled students can download the Starter Kit", async ({ page, browser, request }) => {
    expect((await request.get("/api/starter-kit", { maxRedirects: 0 })).status()).toBe(303);
    const outsider = await createAccount("STUDENT", "outsider");
    await signIn(page, outsider.email);
    await page.waitForURL(/dashboard/);
    const denied = await page.request.get("/api/starter-kit", { maxRedirects: 0 });
    expect(denied.status()).toBe(303);
    expect(denied.headers()["location"]).toContain("/checkout");
    const deniedSheet = await page.request.get("/api/downloads/claude-cheat-sheet", { maxRedirects: 0 });
    expect(deniedSheet.status()).toBe(303);
    expect(deniedSheet.headers()["location"]).toContain("/checkout");
    expect((await request.get("/api/downloads/claude-cheat-sheet", { maxRedirects: 0 })).status()).toBe(303);

    const { student } = await enrolledStudent();
    const context = await browser.newContext({ acceptDownloads: true });
    const studentPage = await context.newPage();
    await signIn(studentPage, student.email);
    await studentPage.waitForURL(/dashboard/);
    const download = studentPage.waitForEvent("download");
    await studentPage.getByRole("link", { name: "Download the kit (ZIP)" }).click();
    expect((await download).suggestedFilename()).toBe("personal-ai-agent-starter-kit.zip");
    const cheatSheet = studentPage.waitForEvent("download");
    await studentPage.getByRole("link", { name: "Claude prompts cheat sheet (PDF)" }).click();
    expect((await cheatSheet).suggestedFilename()).toBe("hyrax-claude-prompts-for-hermes.pdf");
    const pdf = await studentPage.request.get("/api/downloads/claude-cheat-sheet");
    expect(pdf.headers()["content-type"]).toBe("application/pdf");
    expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
    expect((await studentPage.request.get("/api/downloads/not-a-file", { maxRedirects: 0 })).status()).toBe(404);
    await context.close();
  });
});
