import { beforeEach, describe, expect, it } from "vitest";
import type { ContactRepository } from "../contacts/contact";
import type { CampaignRepository, DeliveryRecord } from "./campaign";

/** Behaviour every CampaignRepository implementation must honour. */
export function campaignRepositoryContract(
  makeRepos: () => { campaigns: CampaignRepository; contacts: ContactRepository },
) {
  describe("CampaignRepository contract", () => {
    let repo: CampaignRepository;
    let contacts: ContactRepository;
    const input = { name: "Launch", subject: "Hi", html: "<p>Hi</p>", text: "Hi" };

    beforeEach(() => {
      ({ campaigns: repo, contacts } = makeRepos());
    });

    it("creates a draft campaign", async () => {
      const campaign = await repo.create(input);
      expect(campaign).toMatchObject({ ...input, status: "draft", sentAt: null });
      expect(await repo.findById(campaign.id)).toEqual(campaign);
    });

    it("returns null for an unknown id", async () => {
      expect(await repo.findById("00000000-0000-0000-0000-000000000000")).toBeNull();
    });

    it("lists campaigns newest first", async () => {
      await repo.create({ ...input, name: "first" });
      await repo.create({ ...input, name: "second" });
      expect((await repo.list()).map((c) => c.name)).toEqual(["second", "first"]);
    });

    it("updates status and sentAt", async () => {
      const campaign = await repo.create(input);
      const at = new Date("2026-01-01T00:00:00Z");
      await repo.setStatus(campaign.id, "sent", at);
      expect(await repo.findById(campaign.id)).toMatchObject({ status: "sent", sentAt: at });
    });

    it("upserts deliveries and reports only successful ones", async () => {
      const campaign = await repo.create(input);
      const a = await contacts.create({ email: "a@x.com", firstName: null, lastName: null });
      const b = await contacts.create({ email: "b@x.com", firstName: null, lastName: null });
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
