import { beforeEach, describe, expect, it } from "vitest";
import type { WorkspaceRepository } from "./workspace";

/**
 * Behaviour every WorkspaceRepository implementation must honour.
 * `createUser` must persist a user the repository can reference and return its id.
 */
export function workspaceRepositoryContract(
  makeRepo: () => { workspaces: WorkspaceRepository; createUser: () => Promise<string> },
) {
  describe("WorkspaceRepository contract", () => {
    let repo: WorkspaceRepository;
    let createUser: () => Promise<string>;

    beforeEach(() => {
      ({ workspaces: repo, createUser } = makeRepo());
    });

    it("creates a workspace owned by the user", async () => {
      const userId = await createUser();
      const workspace = await repo.createWithOwner("Acme", userId);

      expect(workspace).toMatchObject({ name: "Acme" });
      expect(workspace.createdAt).toBeInstanceOf(Date);
      expect(await repo.findByMember(userId)).toEqual(workspace);
    });

    it("returns null for a user without workspace", async () => {
      expect(await repo.findByMember(await createUser())).toBeNull();
    });
  });
}
