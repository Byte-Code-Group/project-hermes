import { and, asc, eq } from "drizzle-orm";
import type { Db } from "../db/client";
import { isUniqueViolation } from "../db/errors";
import { contacts } from "../db/schema";
import { ConflictError } from "../shared/errors";
import type { Contact, ContactRepository, NewContact } from "./contact";

export class DrizzleContactRepository implements ContactRepository {
  constructor(private readonly db: Db) {}

  async create(input: NewContact): Promise<Contact> {
    try {
      const [row] = await this.db.insert(contacts).values(input).returning();
      return row;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError(`Contact ${input.email} already exists`);
      }
      throw error;
    }
  }

  async findById(id: string) {
    const [row] = await this.db.select().from(contacts).where(eq(contacts.id, id));
    return row ?? null;
  }

  async findByEmail(workspaceId: string, email: string) {
    const [row] = await this.db
      .select()
      .from(contacts)
      .where(and(eq(contacts.workspaceId, workspaceId), eq(contacts.email, email)));
    return row ?? null;
  }

  list(workspaceId: string) {
    return this.db
      .select()
      .from(contacts)
      .where(eq(contacts.workspaceId, workspaceId))
      .orderBy(asc(contacts.createdAt), asc(contacts.id));
  }

  listSubscribed(workspaceId: string) {
    return this.db
      .select()
      .from(contacts)
      .where(and(eq(contacts.workspaceId, workspaceId), eq(contacts.status, "subscribed")))
      .orderBy(asc(contacts.createdAt), asc(contacts.id));
  }

  async markUnsubscribed(id: string, at: Date) {
    await this.db
      .update(contacts)
      .set({ status: "unsubscribed", unsubscribedAt: at })
      .where(eq(contacts.id, id));
  }
}
