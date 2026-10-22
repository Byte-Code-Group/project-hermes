export interface Credentials {
  user: string;
  password: string;
}

function safeEqual(a: string, b: string): boolean {
  // Constant-time over the longer input so length mismatches don't short-circuit.
  const length = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < length; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export function isAuthorized(header: string | null, expected: Credentials): boolean {
  if (!header?.startsWith("Basic ")) return false;

  let decoded: string;
  try {
    decoded = atob(header.slice("Basic ".length));
  } catch {
    return false;
  }

  const separator = decoded.indexOf(":");
  if (separator < 0) return false;

  const userOk = safeEqual(decoded.slice(0, separator), expected.user);
  const passwordOk = safeEqual(decoded.slice(separator + 1), expected.password);
  return userOk && passwordOk;
}
