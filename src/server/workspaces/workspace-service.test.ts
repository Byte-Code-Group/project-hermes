import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryWorkspaceRepository } from "@/test/fakes/in-memory-workspace-repository";
import { createWorkspaceService } from "./workspace-service";

describe("workspace service", () => {
  let workspaces: InMemoryWorkspaceRepository;
  let service: ReturnType<typeof createWorkspaceService>;

  beforeEach(() => {
    workspaces = new InMemoryWorkspaceRepository();
    service = createWorkspaceService({ workspaces });
  });

  describe("ensureWorkspace", () => {
    it("creates a personal workspace for a new user", async () => {
      const workspace = await service.ensureWorkspace({ id: "u1", name: "Ana Lima" });

      expect(workspace.name).toBe("Ana Lima's workspace");
      expect(workspaces.members).toEqual([{ workspaceId: workspace.id, userId: "u1", role: "owner" }]);
    });

    it("returns the existing workspace instead of creating another", async () => {
      const first = await service.ensureWorkspace({ id: "u1", name: "Ana" });
      const second = await service.ensureWorkspace({ id: "u1", name: "Ana" });

      expect(second).toEqual(first);
      expect(workspaces.items).toHaveLength(1);
    });

    it("falls back to a generic name when the user has none", async () => {
      const workspace = await service.ensureWorkspace({ id: "u1", name: "  " });
      expect(workspace.name).toBe("My workspace");
    });
  });
});
