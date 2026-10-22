import { randomUUID } from "node:crypto";
import type { NewSender, Sender, SenderRepository } from "@/server/senders/sender";
import { ConflictError } from "@/server/shared/errors";

export class InMemorySenderRepository implements SenderRepository {
  readonly items: Sender[] = [];

  async create(input: NewSender): Promise<Sender> {
    if (this.items.some((s) => s.email === input.email)) {
      throw new ConflictError(`Sender ${input.email} already exists`);
    }
    const sender: Sender = { id: randomUUID(), ...input, createdAt: new Date() };
    this.items.push(sender);
    return { ...sender };
  }

  async findById(id: string) {
    const found = this.items.find((s) => s.id === id);
    return found ? { ...found } : null;
  }

  async findByEmail(email: string) {
    const found = this.items.find((s) => s.email === email);
    return found ? { ...found } : null;
  }

  async listByWorkspace(workspaceId: string) {
    return this.items
      .filter((s) => s.workspaceId === workspaceId)
      .sort((a, b) => a.email.localeCompare(b.email))
      .map((s) => ({ ...s }));
  }
}
