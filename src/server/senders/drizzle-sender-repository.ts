import { asc, eq } from "drizzle-orm";
import type { Db } from "../db/client";
import { isUniqueViolation } from "../db/errors";
import { senders } from "../db/schema";
import { ConflictError } from "../shared/errors";
import type { NewSender, Sender, SenderRepository } from "./sender";

export class DrizzleSenderRepository implements SenderRepository {
  constructor(private readonly db: Db) {}

  async create(input: NewSender): Promise<Sender> {
    try {
      const [row] = await this.db.insert(senders).values(input).returning();
      return row;
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictError(`Sender ${input.email} already exists`);
      throw error;
    }
  }

  async findById(id: string) {
    const [row] = await this.db.select().from(senders).where(eq(senders.id, id));
    return row ?? null;
  }

  async findByEmail(email: string) {
    const [row] = await this.db.select().from(senders).where(eq(senders.email, email));
    return row ?? null;
  }

  listByWorkspace(workspaceId: string) {
    return this.db
      .select()
      .from(senders)
      .where(eq(senders.workspaceId, workspaceId))
      .orderBy(asc(senders.email));
  }
}
