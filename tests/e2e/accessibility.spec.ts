import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { createAccount, db, signIn } from "./db";

/** Fails on serious or critical WCAG 2.1 A/AA problems. */
async function scan(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = result.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
  expect(serious.map((violation) => `${path}: ${violation.id} (${violation.nodes.length}) ${violation.nodes[0]?.target.join(" ")}`)).toEqual([]);
}

test.describe("accessibility", () => {
  test("public pages", async ({ page }) => {
    for (const path of ["/", "/login", "/signup", "/forgot-password", "/verify", "/verify/HYX-2222-2222"]) await scan(page, path);
  });

  test("student pages", async ({ page }) => {
    const course = await db.course.findFirstOrThrow();
    const student = await createAccount("STUDENT");
    await db.enrollment.create({ data: { userId: student.id, courseId: course.id } });
    await signIn(page, student.email);
    await page.waitForURL(/dashboard/);
    for (const path of ["/dashboard", "/learn", "/learn/install-hermes", "/learn/quizzes/week-1-quiz", "/learn/assignments/week-1-deploy-and-test", "/live", "/community", "/certificate", "/account"]) await scan(page, path);
  });

  test("admin pages", async ({ page }) => {
    const admin = await createAccount("ADMIN");
    await signIn(page, admin.email);
    await page.waitForURL(/dashboard|admin/);
    const lesson = await db.lesson.findFirstOrThrow({ where: { slug: "install-hermes" } });
    for (const path of ["/admin", "/admin/users", "/admin/content", `/admin/content/lessons/${lesson.id}`, "/admin/submissions", "/admin/live", "/admin/suggestions", "/admin/payments", "/admin/pricing", "/admin/certificates", "/admin/emails", "/admin/emails/enrolment", "/admin/settings", "/admin/audit"]) await scan(page, path);
  });
});
