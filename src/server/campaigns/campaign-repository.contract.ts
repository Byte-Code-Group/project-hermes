import { beforeEach, describe, expect, it } from "vitest";
import type { ContactRepository } from "../contacts/contact";
import type { CampaignRepository, DeliveryRecord, NewCampaign } from "./campaign";

interface Fixtures {
  campaigns: CampaignRepository;
  contacts: ContactRepository;
  /** Persists a workspace with a sender and returns their ids. */
  createWorkspaceWithSender: () => Promise<{ workspaceId: string; senderId: string }>;
}

/** Behaviour every CampaignRepository implementation must honour. */
export function campaignRepositoryContract(makeRepos: () => Fixtures) {
  describe("CampaignRepository contract", () => {
    let repo: CampaignRepository;
    let contacts: ContactRepository;
    let createWorkspaceWithSender: Fixtures["createWorkspaceWithSender"];
    let ids: { workspaceId: string; senderId: string };
    let input: NewCampaign;

    beforeEach(async () => {
      ({ campaigns: repo, contacts, createWorkspaceWithSender } = makeRepos());
      ids = await createWorkspaceWithSender();
      input = { ...ids, name: "Launch", subject: "Hi", html: "<p>Hi</p>", text: "Hi" };
    });

    it("creates a draft campaign", async () => {
      const campaign = await repo.create(input);
      expect(campaign).toMatchObject({ ...input, status: "draft", sentAt: null });
      expect(await repo.findById(campaign.id)).toEqual(campaign);
    });

    it("returns null for an unknown id", async () => {
      expect(await repo.findById("00000000-0000-0000-0000-000000000000")).toBeNull();
    });

    it("lists a workspace's campaigns newest first", async () => {
      await repo.create({ ...input, name: "first" });
      await repo.create({ ...input, name: "second" });
      await repo.create({ ...input, ...(await createWorkspaceWithSender()), name: "other" });
      expect((await repo.list(ids.workspaceId)).map((c) => c.name)).toEqual(["second", "first"]);
    });

    it("updates status and sentAt", async () => {
      const campaign = await repo.create(input);
      const at = new Date("2026-01-01T00:00:00Z");
      await repo.setStatus(campaign.id, "sent", at);
      expect(await repo.findById(campaign.id)).toMatchObject({ status: "sent", sentAt: at });
    });

    it("upserts deliveries and reports only successful ones", async () => {
      const campaign = await repo.create(input);
      const contact = (email: string) =>
        contacts.create({ workspaceId: ids.workspaceId, email, firstName: null, lastName: null });
      const a = await contact("a@x.com");
      const b = await contact("b@x.com");
      const base: Omit<DeliveryRecord, "contactId" | "status"> = {
        campaignId: campaign.id,
        messageId: null,
        error: null,
        at: new Date("2026-01-01T00:00:00Z"),
      };

      await repo.recordDelivery({ ...base, contactId: a.id, status: "failed", error: "boom" });
      await repo.recordDelivery({ ...base, contactId: b.id, status: "sent", messageId: "<b>" });
      expect(await repo.deliveredContactIds(campaign.id)).toEqual(new Set([b.id]));

      await repo.recordDelivery({ ...base, contactId: a.id, status: "sent", messageId: "<a>" });
      expect(await repo.deliveredContactIds(campaign.id)).toEqual(new Set([a.id, b.id]));
    });
  });
}
