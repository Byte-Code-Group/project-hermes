import { ValidationError } from "../shared/errors";

// At least two labels, each 1-63 chars of [a-z0-9-] not starting/ending with "-".
const LABEL = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
const DOMAIN_PATTERN = new RegExp(`^(?:${LABEL}\\.)+[a-z]{2,63}$`);

export function parseDomainName(input: string): string {
  const name = input.trim().toLowerCase().replace(/\.$/, "");
  if (name.length > 253 || !DOMAIN_PATTERN.test(name)) {
    throw new ValidationError(`Invalid domain: "${input}"`);
  }
  return name;
}
