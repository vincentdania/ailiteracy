import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyPaystackSignature } from "@/lib/payments/signatures";

describe("Paystack webhook signature", () => {
  const secret = "sk_test_secret";
  const payload = JSON.stringify({ event: "charge.success", data: { reference: "ref" } });
  const signature = createHmac("sha512", secret).update(payload).digest("hex");
  it("accepts the HMAC-SHA512 of the raw body", () => {
    expect(verifyPaystackSignature(payload, signature, secret)).toBe(true);
  });
  it("rejects a changed body, a wrong key or a missing header", () => {
    expect(verifyPaystackSignature(payload.replace("ref", "ref2"), signature, secret)).toBe(false);
    expect(verifyPaystackSignature(payload, signature, "other")).toBe(false);
    expect(verifyPaystackSignature(payload, null, secret)).toBe(false);
  });
});
