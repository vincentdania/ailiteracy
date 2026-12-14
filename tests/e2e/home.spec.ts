import { expect, test } from "@playwright/test";

test("the homepage shows the course, live price, anchors and structured data", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Build Your Personal AI Agent. Put It to Work." })).toBeVisible();
  for (const id of ["curriculum", "how-it-works", "pricing", "faq"]) await expect(page.locator(`#${id}`)).toHaveCount(1);
  await expect(page.locator("#curriculum li")).toHaveCount(4);
  await expect(page.locator("#pricing").getByText(/^₦[\d,]+$/)).toBeVisible();
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "[]") as { "@type": string }[];
  expect(data.map((item) => item["@type"])).toEqual(["Course", "FAQPage"]);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  // The instructor section stays hidden until an admin enters verified details.
  await expect(page.getByText("Your instructor")).toHaveCount(0);
});
