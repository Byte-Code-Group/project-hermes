import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError } from "../shared/errors";
import type { ContactRepository } from "./contact";

/** Behaviour every ContactRepository implementation must honour. */
export function contactRepositoryContract(makeRepo: () => ContactRepository) {
  describe("ContactRepository contract", () => {
    let repo: ContactRepository;
    const ana = { email: "ana@x.com", firstName: "Ana", lastName: "Lima" };

    beforeEach(() => {
      repo = makeRepo();
    });

    it("creates a subscribed contact", async () => {
      const contact = await repo.create(ana);
      expect(contact).toMatchObject({ ...ana, status: "subscribed", unsubscribedAt: null });
      expect(contact.id).toEqual(expect.any(String));
      expect(contact.createdAt).toBeInstanceOf(Date);
    });

    it("throws ConflictError on duplicate email", async () => {
      await repo.create(ana);
      await expect(repo.create(ana)).rejects.toThrow(ConflictError);
    });

    it("finds by id and email", async () => {
      const created = await repo.create(ana);
      expect(await repo.findById(created.id)).toEqual(created);
      expect(await repo.findByEmail("ana@x.com")).toEqual(created);
    });

    it("returns null when not found", async () => {
      expect(await repo.findById("00000000-0000-0000-0000-000000000000")).toBeNull();
      expect(await repo.findByEmail("ghost@x.com")).toBeNull();
    });

    it("lists contacts in creation order", async () => {
      await repo.create(ana);
      await repo.create({ email: "bob@x.com", firstName: null, lastName: null });
      expect((await repo.list()).map((c) => c.email)).toEqual(["ana@x.com", "bob@x.com"]);
    });

    it("marks a contact unsubscribed and excludes it from listSubscribed", async () => {
      const a = await repo.create(ana);
      await repo.create({ email: "bob@x.com", firstName: null, lastName: null });
      const at = new Date("2026-01-01T00:00:00Z");

      await repo.markUnsubscribed(a.id, at);

      expect(await repo.findById(a.id)).toMatchObject({ status: "unsubscribed", unsubscribedAt: at });
      expect((await repo.listSubscribed()).map((c) => c.email)).toEqual(["bob@x.com"]);
    });
  });
}
