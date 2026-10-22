import type { Workspace, WorkspaceRepository } from "./workspace";

interface Deps {
  workspaces: WorkspaceRepository;
}

export function createWorkspaceService({ workspaces }: Deps) {
  return {
    /** Every user gets a personal workspace on first sign-up. */
    async ensureWorkspace(user: { id: string; name: string }): Promise<Workspace> {
      const existing = await workspaces.findByMember(user.id);
      if (existing) return existing;
      const name = user.name.trim() ? `${user.name.trim()}'s workspace` : "My workspace";
      return workspaces.createWithOwner(name, user.id);
    },

    getWorkspaceForUser(userId: string): Promise<Workspace | null> {
      return workspaces.findByMember(userId);
    },
  };
}

export type WorkspaceService = ReturnType<typeof createWorkspaceService>;
