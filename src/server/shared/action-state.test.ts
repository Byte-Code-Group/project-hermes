import { describe, expect, it } from "vitest";
import { ConflictError, NotFoundError, ValidationError } from "./errors";
import { toActionError } from "./action-state";

describe("toActionError", () => {
  it.each([new ValidationError("bad email"), new ConflictError("dup"), new NotFoundError("gone")])(
    "exposes domain error messages (%s)",
    (error) => {
      expect(toActionError(error)).toEqual({ ok: false, error: error.message });
    },
  );

  it("hides unexpected errors behind a generic message", () => {
    expect(toActionError(new Error("connection refused 10.0.0.5"))).toEqual({
      ok: false,
      error: "Something went wrong. Please try again.",
    });
  });
});
