export type DomainStatus = "pending" | "verified";

export interface Domain {
  id: string;
  workspaceId: string;
  name: string;
  status: DomainStatus;
  providerDomainId: string;
  providerDkimId: string;
  dkimRecordName: string;
  dkimRecordValue: string;
  dkimVerified: boolean;
  spfVerified: boolean;
  dmarcFound: boolean;
  createdAt: Date;
  lastCheckedAt: Date | null;
  verifiedAt: Date | null;
}

export type NewDomain = Pick<
  Domain,
  | "workspaceId"
  | "name"
  | "providerDomainId"
  | "providerDkimId"
  | "dkimRecordName"
  | "dkimRecordValue"
>;

export type DomainCheck = Pick<
  Domain,
  "status" | "dkimVerified" | "spfVerified" | "dmarcFound" | "lastCheckedAt" | "verifiedAt"
>;

export interface DomainRepository {
  /** Throws ConflictError when the domain name is already claimed. */
  create(input: NewDomain): Promise<Domain>;
  findById(id: string): Promise<Domain | null>;
  findByName(name: string): Promise<Domain | null>;
  listByWorkspace(workspaceId: string): Promise<Domain[]>;
  saveCheck(id: string, check: DomainCheck): Promise<void>;
}
