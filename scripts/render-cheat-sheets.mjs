// Renders each content/cheat-sheets/<name>.html to content/starter-kit/cheat-sheets/<name>.pdf.
// The PDFs ship inside the Starter Kit ZIP and as a separate download for enrolled students.
// Usage: node scripts/render-cheat-sheets.mjs
import { readdirSync, mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const root = path.resolve(import.meta.dirname, "..");
const source = path.join(root, "content", "cheat-sheets");
const target = path.join(root, "content", "starter-kit", "cheat-sheets");
mkdirSync(target, { recursive: true });

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage();
for (const file of readdirSync(source).filter((name) => name.endsWith(".html"))) {
  await page.goto(pathToFileURL(path.join(source, file)).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const output = path.join(target, file.replace(/\.html$/, ".pdf"));
  await page.pdf({ path: output, format: "A4", preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
  console.info(`Rendered ${path.relative(root, output)}`);
}
await browser.close();
