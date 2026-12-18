import { expect, test } from "@playwright/test";
import { createAccount, db, signIn } from "./db";

test.describe("admin CMS", () => {
  test("an admin edits a lesson, gives a student access and revokes a certificate", async ({ page, browser }) => {
    const admin = await createAccount("ADMIN");
    await signIn(page, admin.email);
    await page.waitForURL(/dashboard|admin/);

    // Create a hidden lesson, preview it, publish it.
    await page.goto("/admin/content/lessons/new");
    const slug = `admin-test-${Date.now()}`;
    await page.getByLabel("Title").fill("Admin test lesson");
    await page.getByLabel("Web address").fill(slug);
    await page.getByLabel("Lesson (Markdown)").fill("## A heading from the admin\n\n> **Tip:** previews use the student renderer.");
    await page.getByRole("tab", { name: "Preview" }).click();
    await expect(page.getByRole("heading", { name: "A heading from the admin" })).toBeVisible();
    await page.getByRole("tab", { name: "Write" }).click();
    await page.getByRole("button", { name: "Create lesson" }).click();
    await expect(page).toHaveURL(/\/admin\/content\/lessons\/.+\?saved=1/);
    await page.getByLabel("Visible to students").check();
    await page.getByRole("button", { name: "Save lesson" }).click();
    await expect(page.getByText("Lesson saved and visible to students.")).toBeVisible();

    // Give a student access by hand; they can open the new lesson.
    const student = await createAccount("STUDENT");
    await page.goto(`/admin/users/${student.id}`);
    await page.getByLabel("Why? (kept in the audit log)").fill("Scholarship");
    await page.getByRole("button", { name: "Give access" }).click();
    await expect(page.getByText("Access granted.")).toBeVisible();
    const studentContext = await browser.newContext();
    const studentPage = await studentContext.newPage();
    await signIn(studentPage, student.email);
    await studentPage.waitForURL(/dashboard/);
    await studentPage.goto(`/learn/${slug}`);
    await expect(studentPage.getByRole("heading", { name: "A heading from the admin" })).toBeVisible();
    await studentContext.close();

    // Revoke a certificate; the public page says so.
    const course = await db.course.findFirstOrThrow();
    const publicId = `HYX-${String(Date.now()).slice(-8).replace(/[01]/g, "7").slice(0, 4)}-${String(Date.now()).slice(-4).replace(/[01]/g, "8")}`;
    await db.certificate.create({ data: { publicId, userId: student.id, courseId: course.id, recipientName: student.name, courseTitle: course.title, completedAt: new Date(), signatoryName: "Vincent Dania", signatoryTitle: "Chief Executive Officer" } });
    await page.goto(`/admin/certificates?q=${publicId}`);
    await page.getByText("Revoke", { exact: true }).click();
    await page.getByLabel("Reason (kept in the audit log)").fill("Issued by mistake in a test");
    await page.getByRole("button", { name: "Revoke certificate" }).click();
    await expect(page.getByRole("button", { name: "Reinstate" })).toBeVisible();
    await expect(page.getByText("Issued by mistake in a test")).toBeVisible();
    await page.goto(`/verify/${publicId}`);
    await expect(page.getByRole("heading", { name: "This certificate has been revoked" })).toBeVisible();

    // Clean up the lesson so other tests' lesson counts stay as seeded.
    await db.lessonProgress.deleteMany({ where: { lesson: { slug } } });
    await db.lesson.deleteMany({ where: { slug } });
  });

  test("instructors can't open admin-only pages", async ({ page }) => {
    const instructor = await createAccount("INSTRUCTOR");
    await signIn(page, instructor.email);
    await page.waitForURL(/dashboard|admin/);
    for (const path of ["/admin/content", "/admin/payments", "/admin/pricing", "/admin/emails", "/admin/certificates"]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
    }
    await page.goto("/admin");
    await expect(page.getByRole("link", { name: "Payments" })).toHaveCount(0);
  });
});
