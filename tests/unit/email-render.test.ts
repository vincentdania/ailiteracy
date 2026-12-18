import { describe, expect, it } from "vitest";
import { fillPlaceholders, renderEmail } from "@/lib/email/render";
import { EMAIL_TEMPLATES } from "@/lib/email/templates";

describe("email rendering", () => {
  it("fills placeholders and blanks unknown ones", () => {
    expect(fillPlaceholders("Hi {{name}}, {{missing}}!", { name: "Ada" })).toBe("Hi Ada, !");
  });
  it("escapes HTML from student-supplied values", () => {
    const { html } = renderEmail(fillPlaceholders("Hi {{name}}", { name: "<script>alert(1)</script>" }));
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
  it("turns a link-only paragraph into a button and refuses unsafe URLs", () => {
    const { html, text } = renderEmail("[Open](https://learn.hyrax.ng/x)\n\n[Bad](javascript:alert(1))");
    expect(html).toContain('href="https://learn.hyrax.ng/x"');
    expect(html).not.toContain("javascript:");
    expect(text).toContain("Open: https://learn.hyrax.ng/x");
  });
  it("only uses placeholders each template declares", () => {
    for (const [key, template] of Object.entries(EMAIL_TEMPLATES)) {
      const used = [...`${template.subject} ${template.body}`.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]);
      for (const name of used) expect(template.variables, `${key} uses {{${name}}}`).toContain(name);
    }
  });
});
