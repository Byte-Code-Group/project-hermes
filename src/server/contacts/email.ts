import { ValidationError } from "../shared/errors";

// Pragmatic check: local@domain.tld, no whitespace. Real validation is the bounce.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseEmail(input: string): string {
  const email = input.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    throw new ValidationError(`Invalid email address: "${input}"`);
  }
  return email;
}
