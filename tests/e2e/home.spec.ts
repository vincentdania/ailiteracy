import { expect, test } from "@playwright/test";

test("the homepage shows the course, live price, anchors and structured data", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Build, customise and deploy AI agents that work for you." })).toBeVisible();
  for (const id of ["why-agents", "builds", "curriculum", "how-it-works", "starter-kit", "pricing", "faq"]) await expect(page.locator(`#${id}`)).toHaveCount(1);
  await expect(page.locator("#curriculum li")).toHaveCount(4);
  await expect(page.locator("#pricing").getByText(/^₦[\d,]+$/)).toBeVisible();
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "[]") as { "@type": string }[];
  expect(data.map((item) => item["@type"])).toEqual(["Course", "FAQPage"]);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  // The instructor section stays hidden until an admin enters verified details.
  await expect(page.getByText(/your instructor/i)).toHaveCount(0);
  // Every in-page link in the header points at a section that exists.
  for (const href of await page.locator("header a[href^='/#']").evaluateAll((links) => links.map((a) => a.getAttribute("href")))) await expect(page.locator(href!.slice(1))).toHaveCount(1);
  await expect(page.locator("#starter-kit img")).toBeVisible();
});
