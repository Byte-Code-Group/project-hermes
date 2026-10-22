import { describe, expect, it } from "vitest";
import { ValidationError } from "../shared/errors";
import { parseDomainName } from "./domain-name";

describe("parseDomainName", () => {
  it.each([
    ["Example.COM", "example.com"],
    ["  mail.example.com.br ", "mail.example.com.br"],
    ["example.com.", "example.com"],
    ["my-shop.io", "my-shop.io"],
  ])("normalizes %j to %j", (input, expected) => {
    expect(parseDomainName(input)).toBe(expected);
  });

  it.each(["", "localhost", "http://example.com", "exa mple.com", "-bad.com", "bad-.com", "a..com", "user@example.com"])(
    "rejects %j",
    (input) => {
      expect(() => parseDomainName(input)).toThrow(ValidationError);
    },
  );
});
