import { asc, eq } from "drizzle-orm";
import type { Db } from "../db/client";
import { isUniqueViolation } from "../db/errors";
import { domains } from "../db/schema";
import { ConflictError } from "../shared/errors";
import type { Domain, DomainCheck, DomainRepository, NewDomain } from "./domain";

export class DrizzleDomainRepository implements DomainRepository {
  constructor(private readonly db: Db) {}

  async create(input: NewDomain): Promise<Domain> {
    try {
      const [row] = await this.db.insert(domains).values(input).returning();
      return row;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError(`Domain ${input.name} is already registered`);
      }
      throw error;
    }
  }

  async findById(id: string) {
    const [row] = await this.db.select().from(domains).where(eq(domains.id, id));
    return row ?? null;
  }

  async findByName(name: string) {
    const [row] = await this.db.select().from(domains).where(eq(domains.name, name));
    return row ?? null;
  }

  listByWorkspace(workspaceId: string) {
    return this.db
      .select()
      .from(domains)
      .where(eq(domains.workspaceId, workspaceId))
      .orderBy(asc(domains.name));
  }

  async saveCheck(id: string, check: DomainCheck) {
    await this.db.update(domains).set(check).where(eq(domains.id, id));
  }
}
