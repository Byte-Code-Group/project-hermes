import type { EmailProvisioner } from "@/server/mail/email-provisioner";

export class FakeEmailProvisioner implements EmailProvisioner {
  readonly domains: string[] = [];
  readonly senders: string[] = [];
  readonly activeDkims = new Set<string>();
  private counter = 0;

  async createDomain(name: string) {
    this.domains.push(name);
    return { providerDomainId: `ocid.domain.${++this.counter}` };
  }

  async createDkim(providerDomainId: string, selector: string) {
    const domain = this.domains[Number(providerDomainId.split(".").pop()) - 1];
    return {
      providerDkimId: `ocid.dkim.${++this.counter}`,
      recordName: `${selector}._domainkey.${domain}`,
      recordValue: `${selector}.${domain}.dkim.oci.test`,
    };
  }

  async isDkimActive(providerDkimId: string) {
    return this.activeDkims.has(providerDkimId);
  }

  async createSender(email: string) {
    this.senders.push(email);
    return { providerSenderId: `ocid.sender.${++this.counter}` };
  }
}
