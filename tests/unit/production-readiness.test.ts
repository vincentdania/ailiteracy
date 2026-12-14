import { describe, expect, it } from "vitest";
import { productionReadinessIssues } from "@/lib/production-readiness";

const good = {
  INTEGRATION_MODE: "live",
  AUTH_SECRET: "a".repeat(40),
  NEXTAUTH_URL: "https://learn.hyrax.ng",
  RESEND_API_KEY: "re_x",
  EMAIL_FROM: "Learn Hyrax <noreply@updates.hyrax.ng>",
  PAYSTACK_SECRET_KEY: "sk_live_x",
  UPLOAD_DIR: "/data/uploads",
};

describe("production readiness", () => {
  it("passes a complete configuration", () => {
    expect(productionReadinessIssues(good)).toEqual([]);
  });
  it("flags mock mode, weak secrets, http and missing services", () => {
    expect(productionReadinessIssues({ ...good, INTEGRATION_MODE: "mock", AUTH_SECRET: "replace-with-something-long-enough-xx", NEXTAUTH_URL: "http://learn.hyrax.ng", PAYSTACK_SECRET_KEY: "" }))
      .toEqual(["INTEGRATION_MODE", "AUTH_SECRET", "NEXTAUTH_URL", "PAYSTACK_SECRET_KEY"]);
  });
});
