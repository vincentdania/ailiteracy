import { describe, expect, it } from "vitest";
import { isValidMeetingUrl, isValidRecordingUrl, liveClassIcs, liveClassPhase } from "@/lib/live-classes";

const base = { startsAt: new Date("2026-12-20T18:00:00Z"), durationMinutes: 60, status: "PUBLISHED" as const };

describe("liveClassPhase", () => {
  it("opens the join button 15 minutes before and closes it at the end", () => {
    expect(liveClassPhase(base, new Date("2026-12-20T17:44:00Z"))).toBe("upcoming");
    expect(liveClassPhase(base, new Date("2026-12-20T17:45:00Z"))).toBe("joinable");
    expect(liveClassPhase(base, new Date("2026-12-20T18:59:59Z"))).toBe("joinable");
    expect(liveClassPhase(base, new Date("2026-12-20T19:00:00Z"))).toBe("ended");
    expect(liveClassPhase({ ...base, status: "CANCELLED" }, new Date("2026-12-20T18:10:00Z"))).toBe("cancelled");
  });
});

describe("meeting links", () => {
  it("accepts only real Zoom and Meet hosts over https", () => {
    expect(isValidMeetingUrl("ZOOM", "https://us02web.zoom.us/j/123456789?pwd=abc")).toBe(true);
    expect(isValidMeetingUrl("ZOOM", "https://zoom.us/j/1")).toBe(true);
    expect(isValidMeetingUrl("ZOOM", "https://zoom.us.evil.example/j/1")).toBe(false);
    expect(isValidMeetingUrl("ZOOM", "http://zoom.us/j/1")).toBe(false);
    expect(isValidMeetingUrl("GOOGLE_MEET", "https://meet.google.com/abc-defg-hij")).toBe(true);
    expect(isValidMeetingUrl("GOOGLE_MEET", "https://zoom.us/j/1")).toBe(false);
    expect(isValidMeetingUrl("GOOGLE_MEET", "not a url")).toBe(false);
  });
  it("needs https for recordings", () => {
    expect(isValidRecordingUrl("https://youtu.be/abc")).toBe(true);
    expect(isValidRecordingUrl("javascript:alert(1)")).toBe(false);
  });
});

describe("calendar invite", () => {
  it("uses UTC times, escapes text and folds long lines", () => {
    const ics = liveClassIcs({ id: "c1", title: "Skills, workflows; and more", description: "Line one\nLine two ".repeat(10), startsAt: base.startsAt, durationMinutes: 90, platform: "GOOGLE_MEET", meetingUrl: "https://meet.google.com/abc-defg-hij", status: "PUBLISHED", updatedAt: new Date("2026-12-14T10:00:00Z") });
    expect(ics).toContain("DTSTART:20261220T180000Z");
    expect(ics).toContain("DTEND:20261220T193000Z");
    expect(ics).toContain("SUMMARY:Live class: Skills\\, workflows\\; and more");
    expect(ics).toContain("STATUS:CONFIRMED");
    for (const line of ics.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
});
