import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { zipSync } from "fflate";

export const STARTER_KIT_DIR = path.join(process.cwd(), "content", "starter-kit");
export const STARTER_KIT_FILENAME = "personal-ai-agent-starter-kit.zip";

function walk(dir: string, base = dir): string[] {
  return readdirSync(dir).sort().flatMap((name) => {
    if (name.startsWith(".") || name === "__pycache__") return [];
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full, base) : [path.relative(base, full)];
  });
}

let cached: { bytes: Uint8Array; files: string[] } | null = null;

/** The Starter Kit as a ZIP, built from content/starter-kit once per server process. */
export function starterKitZip() {
  if (cached && process.env.NODE_ENV === "production") return cached;
  const files = walk(STARTER_KIT_DIR);
  const entries: Record<string, Uint8Array> = {};
  const mtime = new Date("2026-12-14T00:00:00Z");
  for (const file of files) entries[`personal-ai-agent-starter-kit/${file.split(path.sep).join("/")}`] = readFileSync(path.join(STARTER_KIT_DIR, file));
  cached = { bytes: zipSync(Object.fromEntries(Object.entries(entries).map(([name, data]) => [name, [data, { mtime }]])), { level: 9 }), files };
  return cached;
}

/** PDF downloads for enrolled students, rendered from content/cheat-sheets by scripts/render-cheat-sheets.mjs. */
export const DOWNLOADS = {
  "claude-cheat-sheet": { file: "cheat-sheets/claude-prompts-for-hermes.pdf", filename: "hyrax-claude-prompts-for-hermes.pdf" },
} as const;
export type DownloadSlug = keyof typeof DOWNLOADS;

export function isDownloadSlug(value: string): value is DownloadSlug {
  return Object.hasOwn(DOWNLOADS, value);
}

export function downloadBytes(slug: DownloadSlug) {
  return readFileSync(path.join(STARTER_KIT_DIR, DOWNLOADS[slug].file));
}
