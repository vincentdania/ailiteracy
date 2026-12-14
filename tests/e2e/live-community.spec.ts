import { expect, test } from "@playwright/test";
import { createAccount, db, signIn } from "./db";

const COURSE_SLUG = "personal-ai-agents-masterclass";

test.describe("live classes and community", () => {
  test("staff schedule a class; students see it, download the invite and vote on suggestions", async ({ page, browser }) => {
    const course = await db.course.findUniqueOrThrow({ where: { slug: COURSE_SLUG } });
    const instructor = await createAccount("INSTRUCTOR");
    await signIn(page, instructor.email);
    await page.waitForURL(/dashboard|admin/);
    await page.goto("/admin/live/new");
    const title = `Live build ${Date.now()}`;
    await page.getByLabel("Title").fill(title);
    const start = new Date(Date.now() + 26 * 3_600_000 + 3_600_000);
    await page.getByLabel("Date and start time (WAT)").fill(start.toISOString().slice(0, 16));
    await page.getByLabel("Meeting link").fill("https://meet.google.com/abc-defg-hij");
    await page.getByLabel("Visibility").selectOption("PUBLISHED");
    await page.getByRole("button", { name: "Save class" }).click();
    await expect(page).toHaveURL(/\/admin\/live\/.+\?saved=1/);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();

    const student = await createAccount("STUDENT");
    await db.enrollment.create({ data: { userId: student.id, courseId: course.id } });
    const studentContext = await browser.newContext();
    const studentPage = await studentContext.newPage();
    await signIn(studentPage, student.email);
    await studentPage.waitForURL(/dashboard/);
    await expect(studentPage.getByRole("heading", { name: "Next live class" })).toBeVisible();
    await studentPage.goto("/live");
    await expect(studentPage.getByRole("link", { name: title })).toBeVisible();
    // The meeting link is not shown a day ahead; the calendar invite carries it.
    await expect(studentPage.getByRole("link", { name: /Join on/ })).toHaveCount(0);
    const liveClass = await db.liveClass.findFirstOrThrow({ where: { title } });
    const ics = await studentPage.request.get(`/api/live/${liveClass.id}/ics`);
    expect(ics.headers()["content-type"]).toContain("text/calendar");
    expect(await ics.text()).toContain("meet.google.com/abc-defg-hij");

    await studentPage.goto("/community");
    const suggestion = `Please demo a calendar skill ${Date.now()}`;
    await studentPage.getByLabel("Title").fill(suggestion);
    await studentPage.getByRole("button", { name: "Post", exact: true }).click();
    await expect(studentPage.getByText(/Your suggestion is on the board/)).toBeVisible();
    await studentPage.goto("/community?sort=new");
    const vote = studentPage.getByRole("button", { name: new RegExp(`Remove your upvote from "${suggestion}"`) });
    await expect(vote).toHaveAttribute("aria-pressed", "true");
    await vote.click();
    await expect(studentPage.getByRole("button", { name: new RegExp(`^Upvote "${suggestion}"`) })).toHaveAttribute("aria-pressed", "false");
    await studentContext.close();

    // Signed-out visitors and outsiders can't get the invite.
    expect((await page.context().request.get(`/api/live/${liveClass.id}/ics`)).status()).toBe(200);
    const outsiderContext = await browser.newContext();
    expect((await outsiderContext.request.get(`/api/live/${liveClass.id}/ics`)).status()).toBe(404);
    await outsiderContext.close();
  });
});
