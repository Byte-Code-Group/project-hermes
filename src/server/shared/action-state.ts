import { DomainError } from "./errors";

export type ActionState = { ok: true; message?: string } | { ok: false; error: string } | null;

/** Domain errors are safe to show to the user; anything else is logged and masked. */
export function toActionError(error: unknown): ActionState {
  if (error instanceof DomainError) return { ok: false, error: error.message };
  console.error(error);
  return { ok: false, error: "Something went wrong. Please try again." };
}
