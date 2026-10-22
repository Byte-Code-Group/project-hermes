import { randomUUID } from "node:crypto";
import type { DnsResolver, EmailProvisioner } from "../email-provisioner";
import type { Mailer } from "../mailer";

// Local-development stand-ins for OCI: every domain verifies instantly and emails go to the log.

export function createDevEmailProvisioner(): EmailProvisioner {
  return {
    async createDomain(name) {
      return { providerDomainId: `dev.domain.${name}` };
    },
    async createDkim(providerDomainId, selector) {
      const domain = providerDomainId.replace("dev.domain.", "");
      return {
        providerDkimId: `dev.dkim.${domain}`,
        recordName: `${selector}._domainkey.${domain}`,
        recordValue: `${selector}.${domain}.dkim.dev.local`,
      };
    },
    async isDkimActive() {
      return true;
    },
    async createSender(email) {
      return { providerSenderId: `dev.sender.${email}` };
    },
  };
}

export function createDevDnsResolver(spfInclude: string): DnsResolver {
  return {
    async resolveTxt(hostname) {
      return hostname.startsWith("_dmarc.")
        ? ["v=DMARC1; p=none;"]
        : [`v=spf1 include:${spfInclude} ~all`];
    },
  };
}

export function createLogMailer(log: (line: string) => void = console.info): Mailer {
  return {
    async send(email) {
      log(`[dev-mailer] ${email.from} -> ${email.to}: ${email.subject}\n${email.text}`);
      return { messageId: `<dev-${randomUUID()}@hermes.local>` };
    },
  };
}
