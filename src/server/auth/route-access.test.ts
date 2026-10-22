import { describe, expect, it } from "vitest";
import { isPublicPath } from "./route-access";

describe("isPublicPath", () => {
  it.each(["/login", "/signup", "/api/auth/sign-in/email", "/unsubscribe/abc", "/api/unsubscribe/abc"])(
    "%s is public",
    (path) => {
      expect(isPublicPath(path)).toBe(true);
    },
  );

  it.each(["/", "/campaigns", "/domains/1", "/loginx", "/api/other", "/unsubscribed-list"])(
    "%s requires a session",
    (path) => {
      expect(isPublicPath(path)).toBe(false);
    },
  );
});
