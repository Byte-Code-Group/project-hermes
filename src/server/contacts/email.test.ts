import { describe, expect, it } from "vitest";
import { parseEmail } from "./email";
import { ValidationError } from "../shared/errors";

describe("parseEmail", () => {
  it("normalizes case and surrounding whitespace", () => {
    expect(parseEmail("  John.Doe@Example.COM ")).toBe("john.doe@example.com");
  });

  it.each(["", "plainaddress", "@no-local.com", "no-at.com", "a@b", "a b@c.com"])(
    "rejects invalid address %j",
    (input) => {
      expect(() => parseEmail(input)).toThrow(ValidationError);
    },
  );
});
