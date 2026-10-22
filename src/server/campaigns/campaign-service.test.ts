import { beforeEach, describe, expect, it } from "vitest";
import { FakeMailer } from "@/test/fakes/fake-mailer";
import { InMemoryCampaignRepository } from "@/test/fakes/in-memory-campaign-repository";
import { InMemoryContactRepository } from "@/test/fakes/in-memory-contact-repository";
import { verifyUnsubscribeToken } from "../contacts/unsubscribe-token";
import { ConflictError, NotFoundError, ValidationError } from "../shared/errors";
import { createCampaignService } from "./campaign-service";

const secret = "s3cret";
const now = new Date("2026-01-01T12:00:00Z");

const draft = {
  name: "Launch",
  subject: "Hello {{firstName}}",
  html: "<p>Hi {{firstName}}</p><a href=\"{{unsubscribeUrl}}\">unsubscribe</a>",
  text: "Hi {{firstName}} - unsubscribe: {{unsubscribeUrl}}",
};

describe("campaign service", () => {
  let campaigns: InMemoryCampaignRepository;
  let contacts: InMemoryContactRepository;
  let mailer: FakeMailer;
  let service: ReturnType<typeof createCampaignService>;

  beforeEach(() => {
    campaigns = new InMemoryCampaignRepository();
    contacts = new InMemoryContactRepository();
    mailer = new FakeMailer();
    service = createCampaignService({
      campaigns,
      contacts,
      mailer,
      appUrl: "https://hermes.test",
      unsubscribeSecret: secret,
      now: () => now,
    });
  });

  describe("createCampaign", () => {
    it("creates a draft", async () => {
      const campaign = await service.createCampaign(draft);
      expect(campaign).toMatchObject({ ...draft, status: "draft" });
    });

    it.each(["name", "subject", "html"] as const)("requires %s", async (field) => {
      await expect(service.createCampaign({ ...draft, [field]: "  " })).rejects.toThrow(
        ValidationError,
      );
    });

    it("allows an empty text part", async () => {
      await expect(service.createCampaign({ ...draft, text: "" })).resolves.toBeDefined();
    });
  });

  describe("sendCampaign", () => {
    it("sends a personalized email to every subscribed contact", async () => {
      const ana = await contacts.create({ email: "ana@x.com", firstName: "Ana", lastName: null });
      await contacts.create({ email: "bob@x.com", firstName: "Bob", lastName: null });
      const campaign = await service.createCampaign(draft);

      const result = await service.sendCampaign(campaign.id);

      expect(result).toEqual({ sent: 2, failed: 0, skipped: 0 });
      expect(mailer.sent.map((m) => m.to)).toEqual(["ana@x.com", "bob@x.com"]);

      const [first] = mailer.sent;
      expect(first.subject).toBe("Hello Ana");
      expect(first.html).toContain("<p>Hi Ana</p>");
      expect(first.text).toContain("Hi Ana");

      // Body link opens a confirmation page; header URL accepts RFC 8058 one-click POST.
      const oneClickUrl = first.headers?.["List-Unsubscribe"].slice(1, -1) ?? "";
      expect(oneClickUrl).toMatch(/^https:\/\/hermes\.test\/api\/unsubscribe\/[^/]+$/);
      expect(first.headers?.["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
      const token = decodeURIComponent(oneClickUrl.split("/").pop()!);
      expect(verifyUnsubscribeToken(token, secret)).toBe(ana.id);
      expect(first.html).toContain(`https://hermes.test/unsubscribe/${encodeURIComponent(token)}`);
    });

    it("skips unsubscribed contacts", async () => {
      const ana = await contacts.create({ email: "ana@x.com", firstName: null, lastName: null });
      await contacts.markUnsubscribed(ana.id, now);
      const campaign = await service.createCampaign(draft);

      const result = await service.sendCampaign(campaign.id);

      expect(result.sent).toBe(0);
      expect(mailer.sent).toHaveLength(0);
    });

    it("marks the campaign as sent", async () => {
      const campaign = await service.createCampaign(draft);
      await service.sendCampaign(campaign.id);
      expect(await campaigns.findById(campaign.id)).toMatchObject({ status: "sent", sentAt: now });
    });

    it("records each delivery", async () => {
      const ana = await contacts.create({ email: "ana@x.com", firstName: null, lastName: null });
      const campaign = await service.createCampaign(draft);

      await service.sendCampaign(campaign.id);

      expect(campaigns.deliveries).toEqual([
        {
          campaignId: campaign.id,
          contactId: ana.id,
          status: "sent",
          messageId: "<fake-1@test>",
          error: null,
          at: now,
        },
      ]);
    });

    it("keeps going when one recipient fails and records the error", async () => {
      await contacts.create({ email: "bad@x.com", firstName: null, lastName: null });
      await contacts.create({ email: "ok@x.com", firstName: null, lastName: null });
      mailer.failFor("bad@x.com");
      const campaign = await service.createCampaign(draft);

      const result = await service.sendCampaign(campaign.id);

      expect(result).toEqual({ sent: 1, failed: 1, skipped: 0 });
      expect(campaigns.deliveries.find((d) => d.status === "failed")?.error).toBe(
        "SMTP rejected bad@x.com",
      );
    });

    it("resumes a partially sent campaign without duplicating emails", async () => {
      const ana = await contacts.create({ email: "ana@x.com", firstName: null, lastName: null });
      await contacts.create({ email: "bob@x.com", firstName: null, lastName: null });
      const campaign = await service.createCampaign(draft);
      await campaigns.setStatus(campaign.id, "sending");
      await campaigns.recordDelivery({
        campaignId: campaign.id,
        contactId: ana.id,
        status: "sent",
        messageId: "<old@test>",
        error: null,
        at: now,
      });

      const result = await service.sendCampaign(campaign.id);

      expect(result).toEqual({ sent: 1, failed: 0, skipped: 1 });
      expect(mailer.sent.map((m) => m.to)).toEqual(["bob@x.com"]);
    });

    it("refuses to send a campaign twice", async () => {
      const campaign = await service.createCampaign(draft);
      await service.sendCampaign(campaign.id);
      await expect(service.sendCampaign(campaign.id)).rejects.toThrow(ConflictError);
    });

    it("fails for an unknown campaign", async () => {
      await expect(service.sendCampaign("missing")).rejects.toThrow(NotFoundError);
    });
  });
});
