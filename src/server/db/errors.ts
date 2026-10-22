const UNIQUE_VIOLATION = "23505";

/** Drizzle wraps driver errors; the pg error code lives on the error or its cause. */
export function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  while (current instanceof Error) {
    if ((current as { code?: string }).code === UNIQUE_VIOLATION) return true;
    current = current.cause;
  }
  return false;
}
