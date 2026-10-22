const PUBLIC_PREFIXES = ["/login", "/signup", "/api/auth/", "/unsubscribe/", "/api/unsubscribe/"];

/** Routes reachable without a session: auth pages/API and the recipient-facing unsubscribe flow. */
export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PREFIXES.some((prefix) =>
    prefix.endsWith("/") ? pathname.startsWith(prefix) : pathname === prefix,
  );
}
