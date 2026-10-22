import { setupTestDb } from "@/test/db";
import { insertUser } from "@/test/factories";
import { DrizzleWorkspaceRepository } from "./drizzle-workspace-repository";
import { workspaceRepositoryContract } from "./workspace-repository.contract";

const db = setupTestDb();
workspaceRepositoryContract(() => ({
  workspaces: new DrizzleWorkspaceRepository(db),
  createUser: () => insertUser(db),
}));
