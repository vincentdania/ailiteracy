import { describe, expect, it } from "vitest";
import { unzipSync } from "fflate";
import { loadCourseContent } from "../../prisma/content";
import { identifyFile, safeFileName } from "@/lib/uploads";
import { DOWNLOADS, downloadBytes, isDownloadSlug, starterKitZip } from "@/lib/starter-kit";

describe("upload checks", () => {
  it("identifies files by their bytes, not just their name", () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
    expect(identifyFile("shot.png", png)?.mime).toBe("image/png");
    expect(() => identifyFile("shot.png", Buffer.from("<script>alert(1)</script>"))).toThrow(/does not look like/);
    expect(identifyFile("notes.md", Buffer.from("# My skill\n"))?.mime).toMatch(/text/);
    expect(identifyFile("report.pdf", Buffer.from("%PDF-1.7\n"))?.mime).toBe("application/pdf");
    expect(() => identifyFile("evil.exe", Buffer.from("MZ"))).toThrow(/not an/);
  });
  it("makes stored file names safe", () => {
    const name = safeFileName("../../etc/pass wd<>.md");
    expect(name).not.toMatch(/[\\/<>]/);
    expect(name.endsWith(".md")).toBe(true);
  });
});

describe("course content", () => {
  it("loads four weeks, each with lessons, a quiz and an assignment, plus the final project", () => {
    const { weeks, finalProject } = loadCourseContent();
    expect(weeks.map((week) => week.weekNumber)).toEqual([1, 2, 3, 4]);
    for (const week of weeks) {
      expect(week.lessons.length).toBeGreaterThanOrEqual(4);
      expect(week.quiz?.questions.length).toBeGreaterThanOrEqual(6);
      for (const question of week.quiz?.questions ?? []) expect(question.options.filter((option) => option.correct)).toHaveLength(1);
      expect(week.assignment?.kind).toBe("PRACTICAL");
    }
    expect(finalProject?.kind).toBe("FINAL_PROJECT");
    const slugs = weeks.flatMap((week) => week.lessons.map((lesson) => lesson.slug));
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe("Starter Kit download", () => {
  it("contains the README, deployment guides and every starter skill", () => {
    const files = Object.keys(unzipSync(starterKitZip().bytes));
    expect(files).toContain("personal-ai-agent-starter-kit/README.md");
    expect(files).toContain("personal-ai-agent-starter-kit/cheat-sheets/claude-prompts-for-hermes.pdf");
    expect(files.filter((file) => file.includes("/deployment/")).length).toBeGreaterThanOrEqual(5);
    expect(files.filter((file) => file.endsWith("/SKILL.md")).length).toBeGreaterThanOrEqual(9);
    expect(files.some((file) => file.includes("__pycache__"))).toBe(false);
  });

  it("serves only known downloads, and every one exists as a PDF", () => {
    expect(isDownloadSlug("claude-cheat-sheet")).toBe(true);
    expect(isDownloadSlug("../../.env")).toBe(false);
    expect(isDownloadSlug("toString")).toBe(false);
    for (const slug of Object.keys(DOWNLOADS)) if (isDownloadSlug(slug)) expect(downloadBytes(slug).subarray(0, 5).toString()).toBe("%PDF-");
  });
});
