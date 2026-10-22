import { promises as dns } from "node:dns";
import type { DnsResolver } from "./email-provisioner";

const NO_RECORDS = new Set(["ENODATA", "ENOTFOUND"]);

export function createNodeDnsResolver(
  resolver: Pick<typeof dns, "resolveTxt"> = dns,
): DnsResolver {
  return {
    async resolveTxt(hostname) {
      try {
        const records = await resolver.resolveTxt(hostname);
        // Long TXT values come back split into 255-byte chunks.
        return records.map((chunks) => chunks.join(""));
      } catch (error) {
        if (NO_RECORDS.has((error as { code?: string }).code ?? "")) return [];
        throw error;
      }
    },
  };
}
