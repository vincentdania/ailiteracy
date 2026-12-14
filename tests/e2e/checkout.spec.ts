import { createHmac } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { createAccount, db, signIn } from "./db";
import { MOCK_PAYSTACK_URL, PAYSTACK_TEST_SECRET } from "./support/paystack";

/**
 * Checkout against the local mock Paystack (tests/e2e/support/mock-paystack.mjs).
 * Access must follow from server-side verification only, never from the return URL.
 */

async function course() {
  return db.course.findUniqueOrThrow({ where: { slug: "personal-ai-agents-masterclass" } });
}

async function enrolledCount(userId: string) {
  const { id } = await course();
  return db.enrollment.count({ where: { userId, courseId: id, status: "ACTIVE" } });
}

async function signedInStudent(page: Page) {
  const user = await createAccount("STUDENT", "buyer");
  await signIn(page, user.email);
  await expect(page).toHaveURL(/\/dashboard$/);
  return user;
}

/** Opens checkout, presses Pay and returns the order reference shown by the mock Paystack page. */
async function goToPaystack(page: Page) {
  await page.goto("/checkout");
  await page.getByRole("button", { name: /^Pay ₦/ }).click();
  await expect(page.getByRole("heading", { name: "Mock Paystack checkout" })).toBeVisible();
  return decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
}

/** Paystack event ids are unique per transaction; tests need fresh ones on every run. */
const eventId = () => Date.now() * 10 + Math.floor(Math.random() * 10);

function signedWebhook(reference: string, id: number) {
  const body = JSON.stringify({ event: "charge.success", data: { id, reference, status: "success" } });
  return { data: body, headers: { "content-type": "application/json", "x-paystack-signature": createHmac("sha512", PAYSTACK_TEST_SECRET).update(body).digest("hex") } };
}

test.beforeAll(async () => {
  // Start every run from the list price with no automatic promotions.
  const { id } = await course();
  await db.course.update({ where: { id }, data: { priceKobo: 2_000_000 } });
  await db.discount.updateMany({ where: { code: null }, data: { isActive: false } });
});

test("a successful payment unlocks the course after server-side verification", async ({ page }) => {
  const user = await signedInStudent(page);
  await page.goto("/learn");
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByText("Total today")).toBeVisible();
  await expect(page.getByText("₦20,000").first()).toBeVisible();

  const reference = await goToPaystack(page);
  await expect(page.getByText("NGN 20000.00")).toBeVisible();
  await page.getByRole("button", { name: "Pay successfully" }).click();

  await expect(page).toHaveURL(/\/welcome$/);
  await expect(page.getByRole("heading", { name: /You're in/ })).toBeVisible();
  const order = await db.order.findUniqueOrThrow({ where: { reference } });
  expect(order).toMatchObject({ status: "SUCCESS", amountKobo: 2_000_000, userId: user.id });
  expect(await enrolledCount(user.id)).toBe(1);
  expect(await db.emailMessage.count({ where: { to: user.email, templateKey: { in: ["payment_confirmation", "enrolment"] } } })).toBe(2);

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
  // Paying again is not offered once enrolled.
  await page.goto("/checkout");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("a declined payment does not unlock the course and the student can retry", async ({ page }) => {
  const user = await signedInStudent(page);
  const first = await goToPaystack(page);
  await page.getByRole("button", { name: "Decline payment" }).click();

  await expect(page.getByText("The payment didn't go through")).toBeVisible();
  expect((await db.order.findUniqueOrThrow({ where: { reference: first } })).status).toBe("FAILED");
  expect(await enrolledCount(user.id)).toBe(0);
  await page.goto("/welcome");
  await expect(page).toHaveURL(/\/checkout$/);

  await page.goto(`/checkout/complete?reference=${first}`);
  await page.getByRole("link", { name: "Try again" }).click();
  await expect(page.getByText("Your last payment didn't go through")).toBeVisible();
  const second = await goToPaystack(page);
  expect(second).not.toBe(first);
  await page.getByRole("button", { name: "Pay successfully" }).click();
  await expect(page).toHaveURL(/\/welcome$/);
  expect(await enrolledCount(user.id)).toBe(1);
});

test("a cancelled payment is recorded as abandoned and grants nothing", async ({ page }) => {
  const user = await signedInStudent(page);
  const reference = await goToPaystack(page);
  await page.getByRole("button", { name: "Cancel payment" }).click();
  await expect(page.getByText("The payment wasn't completed")).toBeVisible();
  expect((await db.order.findUniqueOrThrow({ where: { reference } })).status).toBe("ABANDONED");
  expect(await enrolledCount(user.id)).toBe(0);
});

test("a pending transfer waits, then unlocks once Paystack confirms it", async ({ page, request }) => {
  const user = await signedInStudent(page);
  const reference = await goToPaystack(page);
  await page.getByRole("button", { name: "Pay by transfer (pending)" }).click();

  await expect(page.getByText("Confirming your payment with Paystack")).toBeVisible();
  expect(await enrolledCount(user.id)).toBe(0);

  // The bank confirms; Paystack sends a signed webhook, and Paystack may deliver it twice.
  await request.post(`${MOCK_PAYSTACK_URL}/__control/${reference}`, { data: { status: "success" } });
  const id = eventId();
  const firstDelivery = await request.post("/api/webhooks/paystack", signedWebhook(reference, id));
  expect(firstDelivery.status()).toBe(200);
  expect(await firstDelivery.json()).toMatchObject({ outcome: "granted" });
  const secondDelivery = await request.post("/api/webhooks/paystack", signedWebhook(reference, id));
  expect(await secondDelivery.json()).toMatchObject({ duplicate: true });

  // The waiting page notices on its next check.
  await expect(page).toHaveURL(/\/welcome$/, { timeout: 15_000 });
  expect(await enrolledCount(user.id)).toBe(1);
  expect(await db.emailMessage.count({ where: { to: user.email, templateKey: "enrolment" } })).toBe(1);
});

test("the success page and forged webhooks cannot unlock the course", async ({ page, request }) => {
  const user = await signedInStudent(page);
  const reference = await goToPaystack(page);
  // Return to the site without paying, as if the redirect were forged.
  await page.goto(`/checkout/complete?reference=${reference}&trxref=${reference}&status=success`);
  await expect(page.getByText("Confirming your payment with Paystack")).toBeVisible();

  const forged = await request.post("/api/webhooks/paystack", { data: JSON.stringify({ event: "charge.success", data: { id: 1, reference } }), headers: { "content-type": "application/json", "x-paystack-signature": "0".repeat(128) } });
  expect(forged.status()).toBe(401);
  // A correctly signed webhook is still checked against Paystack, which says the payment is not complete.
  const unpaid = await request.post("/api/webhooks/paystack", signedWebhook(reference, eventId()));
  expect(unpaid.status()).toBe(503);

  expect((await db.order.findUniqueOrThrow({ where: { reference } })).status).toBe("PENDING");
  expect(await enrolledCount(user.id)).toBe(0);

  // Someone else's order reference is not visible.
  const other = await createAccount("STUDENT", "other");
  const otherOrder = await db.order.create({ data: { reference: `LH-E2E-${Date.now()}`, userId: other.id, courseId: (await course()).id, listPriceKobo: 2_000_000, discountKobo: 0, amountKobo: 2_000_000 } });
  const response = await page.goto(`/checkout/complete?reference=${otherOrder.reference}`);
  expect(response?.status()).toBe(404);
});

test("a discount code lowers the amount sent to Paystack", async ({ page }) => {
  const code = `E2E${Date.now().toString(36).toUpperCase()}`;
  const discount = await db.discount.create({ data: { name: "Launch offer", code, kind: "PERCENT", value: 25, isActive: true } });
  const user = await signedInStudent(page);
  await page.goto("/checkout");
  await page.getByLabel("Discount code").fill("NOPE-CODE");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("We don't recognise that code.")).toBeVisible();

  await page.getByLabel("Discount code").fill(code.toLowerCase());
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("Code applied.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Pay ₦15,000" })).toBeVisible();

  await page.getByRole("button", { name: "Pay ₦15,000" }).click();
  await expect(page.getByText("NGN 15000.00")).toBeVisible();
  const reference = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
  await page.getByRole("button", { name: "Pay successfully" }).click();
  await expect(page).toHaveURL(/\/welcome$/);

  const order = await db.order.findUniqueOrThrow({ where: { reference } });
  expect(order).toMatchObject({ listPriceKobo: 2_000_000, discountKobo: 500_000, amountKobo: 1_500_000, discountId: discount.id, userId: user.id });
  expect((await db.discount.findUniqueOrThrow({ where: { id: discount.id } })).redemptionCount).toBe(1);
});
