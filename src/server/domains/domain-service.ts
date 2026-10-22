import type { DnsResolver, EmailProvisioner } from "../mail/email-provisioner";
import { ConflictError, NotFoundError } from "../shared/errors";
import { hasDmarc, hasSpfInclude, requiredDnsRecords, type DnsRecord } from "./dns-records";
import type { Domain, DomainRepository } from "./domain";
import { parseDomainName } from "./domain-name";

interface Deps {
  domains: DomainRepository;
  provisioner: EmailProvisioner;
  dns: DnsResolver;
  /** SPF include hostname of the OCI region, e.g. rp.oracleemaildelivery.com */
  spfInclude: string;
  now?: () => Date;
}

function dkimSelector(at: Date): string {
  return `hermes-${at.toISOString().slice(0, 10).replaceAll("-", "")}`;
}

export function createDomainService({ domains, provisioner, dns, spfInclude, now = () => new Date() }: Deps) {
  async function findOwned(workspaceId: string, id: string): Promise<Domain> {
    const domain = await domains.findById(id);
    if (!domain || domain.workspaceId !== workspaceId) {
      throw new NotFoundError("Domain not found");
    }
    return domain;
  }

  return {
    async addDomain(workspaceId: string, input: string): Promise<Domain> {
      const name = parseDomainName(input);
      if (await domains.findByName(name)) {
        throw new ConflictError(`Domain ${name} is already registered`);
      }

      const { providerDomainId } = await provisioner.createDomain(name);
      const dkim = await provisioner.createDkim(providerDomainId, dkimSelector(now()));

      return domains.create({
        workspaceId,
        name,
        providerDomainId,
        providerDkimId: dkim.providerDkimId,
        dkimRecordName: dkim.recordName,
        dkimRecordValue: dkim.recordValue,
      });
    },

    listDomains(workspaceId: string): Promise<Domain[]> {
      return domains.listByWorkspace(workspaceId);
    },

    async getDomain(workspaceId: string, id: string): Promise<{ domain: Domain; records: DnsRecord[] }> {
      const domain = await findOwned(workspaceId, id);
      return { domain, records: requiredDnsRecords(domain, spfInclude) };
    },

    async verifyDomain(workspaceId: string, id: string): Promise<Domain> {
      const domain = await findOwned(workspaceId, id);

      const [dkimVerified, rootTxt, dmarcTxt] = await Promise.all([
        provisioner.isDkimActive(domain.providerDkimId),
        dns.resolveTxt(domain.name),
        dns.resolveTxt(`_dmarc.${domain.name}`),
      ]);
      const spfVerified = hasSpfInclude(rootTxt, spfInclude);
      const verified = dkimVerified && spfVerified;
      const checkedAt = now();

      const check = {
        status: verified ? ("verified" as const) : ("pending" as const),
        dkimVerified,
        spfVerified,
        dmarcFound: hasDmarc(dmarcTxt),
        lastCheckedAt: checkedAt,
        verifiedAt: verified ? (domain.verifiedAt ?? checkedAt) : null,
      };
      await domains.saveCheck(id, check);
      return { ...domain, ...check };
    },
  };
}

export type DomainService = ReturnType<typeof createDomainService>;
