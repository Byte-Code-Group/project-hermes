import { randomUUID } from "node:crypto";
import type { Domain, DomainCheck, DomainRepository, NewDomain } from "@/server/domains/domain";
import { ConflictError } from "@/server/shared/errors";

export class InMemoryDomainRepository implements DomainRepository {
  readonly items: Domain[] = [];

  async create(input: NewDomain): Promise<Domain> {
    if (this.items.some((d) => d.name === input.name)) {
      throw new ConflictError(`Domain ${input.name} is already registered`);
    }
    const domain: Domain = {
      id: randomUUID(),
      ...input,
      status: "pending",
      dkimVerified: false,
      spfVerified: false,
      dmarcFound: false,
      createdAt: new Date(),
      lastCheckedAt: null,
      verifiedAt: null,
    };
    this.items.push(domain);
    return { ...domain };
  }

  async findById(id: string) {
    const found = this.items.find((d) => d.id === id);
    return found ? { ...found } : null;
  }

  async findByName(name: string) {
    const found = this.items.find((d) => d.name === name);
    return found ? { ...found } : null;
  }

  async listByWorkspace(workspaceId: string) {
    return this.items
      .filter((d) => d.workspaceId === workspaceId)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((d) => ({ ...d }));
  }

  async saveCheck(id: string, check: DomainCheck) {
    const found = this.items.find((d) => d.id === id);
    if (found) Object.assign(found, check);
  }
}
