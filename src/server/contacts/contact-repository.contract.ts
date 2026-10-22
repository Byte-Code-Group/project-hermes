import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError } from "../shared/errors";
import type { ContactRepository } from "./contact";

/**
 * Behaviour every ContactRepository implementation must honour.
 * `createWorkspace` must persist a workspace the repository can reference.
 */
export function contactRepositoryContract(
  makeRepo: () => { contacts: ContactRepository; createWorkspace: () => Promise<string> },
) {
  describe("ContactRepository contract", () => {
    let repo: ContactRepository;
    let ws: string;
    let createWorkspace: () => Promise<string>;
    const ana = { email: "ana@x.com", firstName: "Ana", lastName: "Lima" };
    const bob = { email: "bob@x.com", firstName: null, lastName: null };

    beforeEach(async () => {
      ({ contacts: repo, createWorkspace } = makeRepo());
      ws = await createWorkspace();
    });

    it("creates a subscribed contact", async () => {
      const contact = await repo.create({ workspaceId: ws, ...ana });
      expect(contact).toMatchObject({ workspaceId: ws, ...ana, status: "subscribed", unsubscribedAt: null });
      expect(contact.id).toEqual(expect.any(String));
      expect(contact.createdAt).toBeInstanceOf(Date);
    });

    it("throws ConflictError on duplicate email in the same workspace", async () => {
      await repo.create({ workspaceId: ws, ...ana });
      await expect(repo.create({ workspaceId: ws, ...ana })).rejects.toThrow(ConflictError);
    });

    it("allows the same email in another workspace", async () => {
      await repo.create({ workspaceId: ws, ...ana });
      await expect(repo.create({ workspaceId: await createWorkspace(), ...ana })).resolves.toBeDefined();
    });

    it("finds by id and by email within a workspace", async () => {
      const created = await repo.create({ workspaceId: ws, ...ana });
      expect(await repo.findById(created.id)).toEqual(created);
      expect(await repo.findByEmail(ws, "ana@x.com")).toEqual(created);
      expect(await repo.findByEmail(await createWorkspace(), "ana@x.com")).toBeNull();
    });

    it("returns null when not found", async () => {
      expect(await repo.findById("00000000-0000-0000-0000-000000000000")).toBeNull();
      expect(await repo.findByEmail(ws, "ghost@x.com")).toBeNull();
    });

    it("lists a workspace's contacts in creation order", async () => {
      await repo.create({ workspaceId: ws, ...ana });
      await repo.create({ workspaceId: ws, ...bob });
      await repo.create({ workspaceId: await createWorkspace(), email: "other@x.com", firstName: null, lastName: null });
      expect((await repo.list(ws)).map((c) => c.email)).toEqual(["ana@x.com", "bob@x.com"]);
    });

    it("marks a contact unsubscribed and excludes it from listSubscribed", async () => {
      const a = await repo.create({ workspaceId: ws, ...ana });
      await repo.create({ workspaceId: ws, ...bob });
      await repo.create({ workspaceId: await createWorkspace(), email: "other@x.com", firstName: null, lastName: null });
      const at = new Date("2026-01-01T00:00:00Z");

      await repo.markUnsubscribed(a.id, at);

      expect(await repo.findById(a.id)).toMatchObject({ status: "unsubscribed", unsubscribedAt: at });
      expect((await repo.listSubscribed(ws)).map((c) => c.email)).toEqual(["bob@x.com"]);
    });
  });
}
