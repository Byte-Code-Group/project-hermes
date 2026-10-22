import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError } from "../shared/errors";
import type { NewSender, SenderRepository } from "./sender";

/** `createDomain` must persist a workspace + domain and return their ids. */
export function senderRepositoryContract(
  makeRepo: () => {
    senders: SenderRepository;
    createDomain: () => Promise<{ workspaceId: string; domainId: string }>;
  },
) {
  describe("SenderRepository contract", () => {
    let repo: SenderRepository;
    let createDomain: () => Promise<{ workspaceId: string; domainId: string }>;

    const input = (ids: { workspaceId: string; domainId: string }, email = "news@example.com"): NewSender => ({
      ...ids,
      email,
      name: "Acme News",
      providerSenderId: "ocid.sender",
    });

    beforeEach(() => {
      ({ senders: repo, createDomain } = makeRepo());
    });

    it("creates and finds a sender", async () => {
      const sender = await repo.create(input(await createDomain()));

      expect(sender).toMatchObject({ email: "news@example.com", name: "Acme News" });
      expect(sender.createdAt).toBeInstanceOf(Date);
      expect(await repo.findById(sender.id)).toEqual(sender);
      expect(await repo.findByEmail("news@example.com")).toEqual(sender);
    });

    it("rejects a duplicate email", async () => {
      const ids = await createDomain();
      await repo.create(input(ids));
      await expect(repo.create(input(ids))).rejects.toThrow(ConflictError);
    });

    it("returns null when not found", async () => {
      expect(await repo.findById("00000000-0000-0000-0000-000000000000")).toBeNull();
      expect(await repo.findByEmail("ghost@example.com")).toBeNull();
    });

    it("lists a workspace's senders by email", async () => {
      const ids = await createDomain();
      await repo.create(input(ids, "z@example.com"));
      await repo.create(input(ids, "a@example.com"));
      await repo.create(input(await createDomain(), "other@example.org"));

      expect((await repo.listByWorkspace(ids.workspaceId)).map((s) => s.email)).toEqual([
        "a@example.com",
        "z@example.com",
      ]);
    });
  });
}
