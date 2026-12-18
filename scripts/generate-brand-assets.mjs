// Regenerates the site's raster assets in the Hyrax brand: app icons, the social
// preview image. Run with `pnpm brand:assets`.
// Uses Playwright's Chromium and the self-hosted brand fonts, so output is identical on any machine.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const root = process.cwd();
const read = (file) => readFile(path.join(root, file));
const NAVY = "#10294f";
const PAPER = "#faf7f2";
const SAND = "#f2ece4";
const BODY = "#26324a";
const ACCENT = "#c8742b";

const font = async (file) => `data:font/woff2;base64,${(await read(file)).toString("base64")}`;
const fontFile = (pkg, name) => `node_modules/@fontsource/${pkg}/files/${name}`;
const fraunces = await font(fontFile("fraunces", "fraunces-latin-700-normal.woff2"));
const sans400 = await font(fontFile("public-sans", "public-sans-latin-400-normal.woff2"));
const sans600 = await font(fontFile("public-sans", "public-sans-latin-600-normal.woff2"));
const svgInner = (svg) => svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
const markSvg = (await read("public/brand/hyrax-mark.svg")).toString();
const MARK_PATH = /<path[^>]*\sd="([^"]+)"/.exec(markSvg)[1];
const MARK_VIEWBOX = /viewBox="([^"]+)"/.exec(markSvg)[1];
const wordmarkWhite = svgInner((await read("public/brand/hyrax-logo-white.svg")).toString());
const wordmarkNavy = wordmarkWhite.replaceAll('fill="#fff"', `fill="${NAVY}"`);
const WORDMARK_VIEWBOX = "0 0 178.721 43.026";

const mark = (fill, style = "") => `<svg viewBox="${MARK_VIEWBOX}" style="${style}"><path d="${MARK_PATH}" fill="${fill}"/></svg>`;
const wordmark = (inner, height) => `<svg viewBox="${WORDMARK_VIEWBOX}" style="height:${height}px;width:auto">${inner}</svg>`;
const escape = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const page = (body, width, height) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Fraunces;src:url(${fraunces}) format("woff2");font-weight:700}
@font-face{font-family:"Public Sans";src:url(${sans400}) format("woff2");font-weight:400}
@font-face{font-family:"Public Sans";src:url(${sans600}) format("woff2");font-weight:600}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${width}px;height:${height}px;overflow:hidden}
body{font-family:"Public Sans",sans-serif;-webkit-font-smoothing:antialiased}
.display{font-family:Fraunces,serif;font-weight:700;letter-spacing:-.01em}
.eyebrow{font-weight:600;text-transform:uppercase;letter-spacing:.14em}
</style></head><body>${body}</body></html>`;

// App icon: the Hyrax mark in white on brand navy. Maskable icons keep the mark inside the 80% safe zone.
const icon = (size, { maskable = false } = {}) => page(`<div style="width:${size}px;height:${size}px;display:grid;place-items:center;background:${NAVY};border-radius:${maskable ? 0 : size * 0.22}px">${mark("#fff", `width:${size * (maskable ? 0.46 : 0.6)}px;height:auto`)}</div>`, size, size);

const og = () => page(`<div style="width:1200px;height:630px;display:flex;background:${PAPER};color:${NAVY}">
  <div style="flex:1;display:flex;flex-direction:column;padding:68px 0 60px 80px">
    <div style="display:flex;align-items:center;gap:22px">${wordmark(wordmarkNavy, 46)}<span style="height:40px;width:2px;background:${NAVY}"></span><span style="font-size:28px;font-weight:600">Learn</span></div>
    <p class="eyebrow" style="margin-top:64px;font-size:20px;color:${ACCENT}">Personal AI Agents Masterclass</p>
    <h1 class="display" style="margin-top:18px;font-size:64px;line-height:1.06">Build your personal<br>AI agent. Put it to work.</h1>
    <p style="margin-top:26px;font-size:26px;line-height:1.45;color:${BODY};max-width:660px">Deploy Hermes Agent, personalise it and teach it new skills. No coding required.</p>
    <div style="margin-top:auto;display:flex;gap:12px">${["Self-paced", "Weekly live classes", "Verifiable certificate"].map((t) => `<span style="padding:10px 20px;border-radius:999px;background:${SAND};font-size:21px;font-weight:600">${t}</span>`).join("")}</div>
  </div>
  <div style="width:300px;background:${NAVY};display:flex;flex-direction:column;justify-content:space-between;padding:68px 44px 60px">
    ${mark("#ffffff", "width:150px;height:auto")}
    <div><span style="display:block;width:56px;height:4px;background:${ACCENT}"></span><p style="margin-top:18px;font-size:26px;font-weight:600;color:#fff">learn.hyrax.ng</p></div>
  </div>
</div>`, 1200, 630);

const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {});
const context = await browser.newContext({ deviceScaleFactor: 1 });
const tab = await context.newPage();
async function shoot(html, width, height) {
  await tab.setViewportSize({ width, height });
  await tab.setContent(html, { waitUntil: "load" });
  await tab.evaluate(() => document.fonts.ready);
  return tab.screenshot({ type: "png", clip: { x: 0, y: 0, width, height }, omitBackground: true });
}
async function render(file, html, width, height) {
  await writeFile(path.join(root, file), await shoot(html, width, height));
  console.info(`wrote ${file}`);
}
// favicon.ico holding PNG frames (supported by every current browser).
async function favicon(file, sizes) {
  const frames = [];
  for (const size of sizes) frames.push({ size, png: await shoot(icon(size), size, size) });
  const header = Buffer.alloc(6 + 16 * frames.length);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(frames.length, 4);
  let offset = header.length;
  frames.forEach(({ size, png }, i) => {
    const at = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, at); header.writeUInt8(size >= 256 ? 0 : size, at + 1);
    header.writeUInt16LE(1, at + 4); header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(png.length, at + 8); header.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  await writeFile(path.join(root, file), Buffer.concat([header, ...frames.map((f) => f.png)]));
  console.info(`wrote ${file}`);
}

await render("public/icons/icon-192.png", icon(192), 192, 192);
await render("public/icons/icon-512.png", icon(512), 512, 512);
await render("public/icons/icon-maskable-512.png", icon(512, { maskable: true }), 512, 512);
await render("public/icons/apple-touch-icon.png", icon(180, { maskable: true }), 180, 180);
await favicon("public/favicon.ico", [16, 32, 48]);
await render("public/og.png", og(), 1200, 630);
await writeFile(path.join(root, "public/icons/icon-source.svg"), `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${NAVY}"/><svg x="102.4" y="102.4" width="307.2" height="307.2" viewBox="${MARK_VIEWBOX}"><path d="${MARK_PATH}" fill="#fff"/></svg></svg>\n`);
console.info("wrote public/icons/icon-source.svg");
await browser.close();
