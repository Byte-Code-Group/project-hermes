import { describe, expect, it } from "vitest";
import { signUnsubscribeToken, verifyUnsubscribeToken } from "./unsubscribe-token";

const secret = "test-secret";

describe("unsubscribe token", () => {
  it("round-trips the contact id", () => {
    const token = signUnsubscribeToken("contact-123", secret);
    expect(verifyUnsubscribeToken(token, secret)).toBe("contact-123");
  });

  it("rejects a token signed with another secret", () => {
    const token = signUnsubscribeToken("contact-123", "other-secret");
    expect(verifyUnsubscribeToken(token, secret)).toBeNull();
  });

  it("rejects a tampered payload", () => {
    const [, signature] = signUnsubscribeToken("contact-123", secret).split(".");
    const forged = `${Buffer.from("contact-999").toString("base64url")}.${signature}`;
    expect(verifyUnsubscribeToken(forged, secret)).toBeNull();
  });

  it.each(["", "garbage", "a.b.c", "."])("rejects malformed token %j", (token) => {
    expect(verifyUnsubscribeToken(token, secret)).toBeNull();
  });
});
