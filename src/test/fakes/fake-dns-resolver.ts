import type { DnsResolver } from "@/server/mail/email-provisioner";

export class FakeDnsResolver implements DnsResolver {
  readonly records = new Map<string, string[]>();

  set(hostname: string, ...values: string[]) {
    this.records.set(hostname, values);
  }

  async resolveTxt(hostname: string) {
    return this.records.get(hostname) ?? [];
  }
}
