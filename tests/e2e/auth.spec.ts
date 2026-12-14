import { expect, test, type Page } from "@playwright/test";
import { createAccount, db, PASSWORD, uniqueEmail } from "./db";

async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function expectNoHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
}

test("a new student signs up, confirms their email and reaches the dashboard", async ({ page }) => {
  const email = uniqueEmail("signup");
  await page.goto("/signup");
  await expectNoHorizontalScroll(page);
  await page.getByLabel("Full name").fill("Chiamaka Obi");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  const confirmUrl = await page.getByRole("link", { name: "Open the confirmation link" }).getAttribute("href");
  const message = await db.emailMessage.findFirstOrThrow({ where: { to: email, templateKey: "verify_email" } });
  expect(message.status).toBe("SENT");

  // Signing in before confirming is refused with a clear next step.
  await signIn(page, email);
  await expect(page.getByText("Please confirm your email address first")).toBeVisible();

  await page.goto(confirmUrl!);
  await expect(page.getByRole("heading", { name: "Email confirmed" })).toBeVisible();

  await signIn(page, email);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Welcome, Chiamaka" })).toBeVisible();
  await expect(page.getByText("Personal AI Agents Masterclass")).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("wrong passwords are refused and protected pages need sign-in", async ({ page }) => {
  const user = await createAccount("STUDENT");
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount/);
  await page.getByLabel("Email address").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That email and password don't match")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/account$/);
});

test("a student resets a forgotten password, and the old one stops working", async ({ page }) => {
  const user = await createAccount("STUDENT");
  await page.goto("/forgot-password");
  await page.getByLabel("Email address").fill(user.email);
  await page.getByRole("button", { name: "Email me a reset link" }).click();
  await page.getByRole("link", { name: /Open the link/ }).click();
  await page.getByLabel("New password", { exact: true }).fill("BrandNewPass123");
  await page.getByLabel("Confirm new password").fill("BrandNewPass123");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("Your password has been changed")).toBeVisible();
  await signIn(page, user.email);
  await expect(page.getByText("That email and password don't match")).toBeVisible();
  await signIn(page, user.email, "BrandNewPass123");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("students cannot open the admin area", async ({ page }) => {
  const user = await createAccount("STUDENT");
  await signIn(page, user.email);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome");
  const response = await page.goto("/admin");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);
});

test("an admin suspends a student, who is signed out at once", async ({ browser }) => {
  const admin = await createAccount("ADMIN");
  const student = await createAccount("STUDENT");
  const studentContext = await browser.newContext();
  const studentPage = await studentContext.newPage();
  await signIn(studentPage, student.email);
  await expect(studentPage).toHaveURL(/\/dashboard$/);

  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await signIn(adminPage, admin.email, PASSWORD);
  await expect(adminPage).toHaveURL(/\/dashboard$/);
  await adminPage.goto("/admin/users?q=" + encodeURIComponent(student.email));
  await adminPage.getByRole("link", { name: student.name }).click();
  await adminPage.getByLabel("Reason (kept in the audit log)").fill("Shared their login");
  await adminPage.getByRole("button", { name: "Suspend account" }).click();
  // The page re-renders in its suspended state.
  await expect(adminPage.getByRole("button", { name: "Reinstate account" })).toBeVisible();
  await expect(adminPage.getByText("Reason: Shared their login")).toBeVisible();

  await studentPage.reload();
  await expect(studentPage).toHaveURL(/\/login/);
  await signIn(studentPage, student.email);
  await expect(studentPage.getByText("This account has been suspended")).toBeVisible();

  await adminPage.goto("/admin/audit");
  await expect(adminPage.getByText("user.suspended").first()).toBeVisible();
  await studentContext.close();
  await adminContext.close();
});

test("public pages fit small screens", async ({ page }) => {
  for (const path of ["/", "/login", "/signup", "/forgot-password"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoHorizontalScroll(page);
  }
});
