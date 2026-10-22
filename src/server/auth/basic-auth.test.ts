import { describe, expect, it } from "vitest";
import { isAuthorized } from "./basic-auth";

const creds = { user: "admin", password: "p@ss:word" };
const header = (value: string) => `Basic ${btoa(value)}`;

describe("isAuthorized", () => {
  it("accepts matching credentials (password may contain colons)", () => {
    expect(isAuthorized(header("admin:p@ss:word"), creds)).toBe(true);
  });

  it.each([
    ["wrong password", header("admin:nope")],
    ["wrong user", header("root:p@ss:word")],
    ["missing header", null],
    ["other scheme", "Bearer abc"],
    ["invalid base64", "Basic %%%"],
    ["no separator", header("adminp@ss")],
  ])("rejects %s", (_, value) => {
    expect(isAuthorized(value, creds)).toBe(false);
  });
});
