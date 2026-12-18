import type { Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

const url = process.env.E2E_DATABASE_URL;
if (!url) throw new Error("Set E2E_DATABASE_URL to the database the app under test uses.");

export const db = new PrismaClient({ datasources: { db: { url } } });

export const uniqueEmail = (label: string) => `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;

/** Creates a confirmed account with a known password (bcrypt of "Passw0rd!long"). */
export async function createAccount(role: "STUDENT" | "INSTRUCTOR" | "ADMIN", label = role.toLowerCase()) {
  const bcrypt = await import("bcryptjs");
  return db.user.create({ data: { email: uniqueEmail(label), name: `${label[0]!.toUpperCase()}${label.slice(1)} Tester`, role, emailVerified: new Date(), passwordHash: await bcrypt.hash(PASSWORD, 10) } });
}

export const PASSWORD = "Passw0rd!long";

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}
