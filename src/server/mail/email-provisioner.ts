/** Provider-side setup of sending identities (OCI Email Delivery). */
export interface EmailProvisioner {
  createDomain(name: string): Promise<{ providerDomainId: string }>;
  /** Returns the CNAME record the customer must publish for DKIM. */
  createDkim(
    providerDomainId: string,
    selector: string,
  ): Promise<{ providerDkimId: string; recordName: string; recordValue: string }>;
  isDkimActive(providerDkimId: string): Promise<boolean>;
  createSender(email: string): Promise<{ providerSenderId: string }>;
}

export interface DnsResolver {
  /** TXT records for a hostname, each joined into one string. Empty when none exist. */
  resolveTxt(hostname: string): Promise<string[]>;
}
