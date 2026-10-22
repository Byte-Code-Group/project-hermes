import { eq, getTableColumns } from "drizzle-orm";
import type { Db } from "../db/client";
import { workspaceMembers, workspaces } from "../db/schema";
import type { Workspace, WorkspaceRepository } from "./workspace";

export class DrizzleWorkspaceRepository implements WorkspaceRepository {
  constructor(private readonly db: Db) {}

  createWithOwner(name: string, ownerId: string): Promise<Workspace> {
    return this.db.transaction(async (tx) => {
      const [workspace] = await tx.insert(workspaces).values({ name }).returning();
      await tx
        .insert(workspaceMembers)
        .values({ workspaceId: workspace.id, userId: ownerId, role: "owner" });
      return workspace;
    });
  }

  async findByMember(userId: string) {
    const [row] = await this.db
      .select(getTableColumns(workspaces))
      .from(workspaces)
      .innerJoin(workspaceMembers, eq(workspaceMembers.workspaceId, workspaces.id))
      .where(eq(workspaceMembers.userId, userId))
      .orderBy(workspaceMembers.createdAt)
      .limit(1);
    return row ?? null;
  }
}
