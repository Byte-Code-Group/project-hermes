import type { Domain } from "./domain";

export interface DnsRecord {
  purpose: "DKIM" | "SPF" | "DMARC";
  type: "CNAME" | "TXT";
  host: string;
  value: string;
  /** Required records gate verification; the rest are recommendations. */
  required: boolean;
  ok: boolean;
}

type DomainDnsState = Pick<
  Domain,
  "name" | "dkimRecordName" | "dkimRecordValue" | "dkimVerified" | "spfVerified" | "dmarcFound"
>;

export function requiredDnsRecords(domain: DomainDnsState, spfInclude: string): DnsRecord[] {
  return [
    {
      purpose: "DKIM",
      type: "CNAME",
      host: domain.dkimRecordName,
      value: domain.dkimRecordValue,
      required: true,
      ok: domain.dkimVerified,
    },
    {
      purpose: "SPF",
      type: "TXT",
      host: domain.name,
      value: `v=spf1 include:${spfInclude} ~all`,
      required: true,
      ok: domain.spfVerified,
    },
    {
      purpose: "DMARC",
      type: "TXT",
      host: `_dmarc.${domain.name}`,
      value: "v=DMARC1; p=none;",
      required: false,
      ok: domain.dmarcFound,
    },
  ];
}

export function hasSpfInclude(txtRecords: string[], spfInclude: string): boolean {
  const wanted = `include:${spfInclude.toLowerCase()}`;
  return txtRecords
    .map((record) => record.trim().toLowerCase())
    .filter((record) => record.startsWith("v=spf1"))
    .some((record) => record.split(/\s+/).includes(wanted));
}

export function hasDmarc(txtRecords: string[]): boolean {
  return txtRecords.some((record) => record.trim().toLowerCase().startsWith("v=dmarc1"));
}
