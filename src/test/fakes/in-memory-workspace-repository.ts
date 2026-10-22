import { randomUUID } from "node:crypto";
import type { Workspace, WorkspaceRepository } from "@/server/workspaces/workspace";

export class InMemoryWorkspaceRepository implements WorkspaceRepository {
  readonly items: Workspace[] = [];
  readonly members: { workspaceId: string; userId: string; role: "owner" | "member" }[] = [];

  async createWithOwner(name: string, ownerId: string): Promise<Workspace> {
    const workspace: Workspace = { id: randomUUID(), name, createdAt: new Date() };
    this.items.push(workspace);
    this.members.push({ workspaceId: workspace.id, userId: ownerId, role: "owner" });
    return { ...workspace };
  }

  async findByMember(userId: string) {
    const membership = this.members.find((m) => m.userId === userId);
    const found = this.items.find((w) => w.id === membership?.workspaceId);
    return found ? { ...found } : null;
  }
}
