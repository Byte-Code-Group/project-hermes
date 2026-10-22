import { createHmac, timingSafeEqual } from "node:crypto";

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function signUnsubscribeToken(contactId: string, secret: string): string {
  const payload = Buffer.from(contactId).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

/** Returns the contact id, or null when the token is malformed or forged. */
export function verifyUnsubscribeToken(token: string, secret: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  if (!payload || !signature) return null;

  const expected = Buffer.from(sign(payload, secret));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return null;
  }
  return Buffer.from(payload, "base64url").toString();
}
