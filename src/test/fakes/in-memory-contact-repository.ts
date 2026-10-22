import { randomUUID } from "node:crypto";
import type { Contact, ContactRepository, NewContact } from "@/server/contacts/contact";
import { ConflictError } from "@/server/shared/errors";

export class InMemoryContactRepository implements ContactRepository {
  readonly items: Contact[] = [];

  async create(input: NewContact): Promise<Contact> {
    if (this.items.some((c) => c.workspaceId === input.workspaceId && c.email === input.email)) {
      throw new ConflictError(`Contact ${input.email} already exists`);
    }
    const contact: Contact = {
      id: randomUUID(),
      ...input,
      status: "subscribed",
      createdAt: new Date(),
      unsubscribedAt: null,
    };
    this.items.push(contact);
    return { ...contact };
  }

  async findById(id: string) {
    const found = this.items.find((c) => c.id === id);
    return found ? { ...found } : null;
  }

  async findByEmail(workspaceId: string, email: string) {
    const found = this.items.find((c) => c.workspaceId === workspaceId && c.email === email);
    return found ? { ...found } : null;
  }

  async list(workspaceId: string) {
    return this.items.filter((c) => c.workspaceId === workspaceId).map((c) => ({ ...c }));
  }

  async listSubscribed(workspaceId: string) {
    return this.items
      .filter((c) => c.workspaceId === workspaceId && c.status === "subscribed")
      .map((c) => ({ ...c }));
  }

  async markUnsubscribed(id: string, at: Date) {
    const found = this.items.find((c) => c.id === id);
    if (found) {
      found.status = "unsubscribed";
      found.unsubscribedAt = at;
    }
  }
}
