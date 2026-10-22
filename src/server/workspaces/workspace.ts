export interface Workspace {
  id: string;
  name: string;
  createdAt: Date;
}

export interface WorkspaceRepository {
  /** Creates the workspace and makes `ownerId` its owner, atomically. */
  createWithOwner(name: string, ownerId: string): Promise<Workspace>;
  findByMember(userId: string): Promise<Workspace | null>;
}
