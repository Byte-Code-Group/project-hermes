import { beforeEach, describe, expect, it } from "vitest";
import { FakeMailer } from "@/test/fakes/fake-mailer";
import { InMemoryCampaignRepository } from "@/test/fakes/in-memory-campaign-repository";
import { InMemoryContactRepository } from "@/test/fakes/in-memory-contact-repository";
import { InMemorySenderRepository } from "@/test/fakes/in-memory-sender-repository";
import { verifyUnsubscribeToken } from "../contacts/unsubscribe-token";
import type { Sender } from "../senders/sender";
import { ConflictError, NotFoundError, ValidationError } from "../shared/errors";
import { createCampaignService } from "./campaign-service";

const secret = "s3cret";
const now = new Date("2026-01-01T12:00:00Z");
const WS = "ws1";

const content = {
  name: "Launch",
  subject: "Hello {{firstName}}",
  html: '<p>Hi {{firstName}}</p><a href="{{unsubscribeUrl}}">unsubscribe</a>',
  text: "Hi {{firstName}} - unsubscribe: {{unsubscribeUrl}}",
};

describe("campaign service", () => {
  let campaigns: InMemoryCampaignRepository;
  let contacts: InMemoryContactRepository;
  let senders: InMemorySenderRepository;
  let mailer: FakeMailer;
  let sender: Sender;
  let service: ReturnType<typeof createCampaignService>;

  const addContact = (email: string, firstName: string | null = null, workspaceId = WS) =>
    contacts.create({ workspaceId, email, firstName, lastName: null });

  const draft = () => service.createCampaign(WS, { ...content, senderId: sender.id });

  beforeEach(async () => {
    campaigns = new InMemoryCampaignRepository();
    contacts = new InMemoryContactRepository();
    senders = new InMemorySenderRepository();
    mailer = new FakeMailer();
    sender = await senders.create({
      workspaceId: WS,
      domainId: "d1",
      email: "news@acme.com",
      name: "Acme News",
      providerSenderId: "ocid.sender",
    });
    service = createCampaignService({
      campaigns,
      contacts,
      senders,
      mailer,
      appUrl: "https://hermes.test",
      unsubscribeSecret: secret,
      now: () => now,
    });
  });

  describe("createCampaign", () => {
    it("creates a draft in the workspace", async () => {
      const campaign = await draft();
      expect(campaign).toMatchObject({ ...content, workspaceId: WS, senderId: sender.id, status: "draft" });
    });

    it.each(["name", "subject", "html"] as const)("requires %s", async (field) => {
      await expect(
        service.createCampaign(WS, { ...content, senderId: sender.id, [field]: "  " }),
      ).rejects.toThrow(ValidationError);
    });

    it("allows an empty text part", async () => {
      await expect(
        service.createCampaign(WS, { ...content, text: "", senderId: sender.id }),
      ).resolves.toBeDefined();
    });

    it("requires a sender of the same workspace", async () => {
      await expect(service.createCampaign("ws2", { ...content, senderId: sender.id })).rejects.toThrow(
        /choose a sender/i,
      );
      await expect(service.createCampaign(WS, { ...content, senderId: "" })).rejects.toThrow(
        /choose a sender/i,
      );
    });
  });

  describe("reading", () => {
    it("lists only the workspace's campaigns", async () => {
      await draft();
      expect(await service.listCampaigns("ws2")).toEqual([]);
      expect(await service.listCampaigns(WS)).toHaveLength(1);
    });

    it("hides a campaign from other workspaces", async () => {
      const campaign = await draft();
      expect(await service.getCampaign(WS, campaign.id)).toMatchObject({ id: campaign.id });
      expect(await service.getCampaign("ws2", campaign.id)).toBeNull();
    });
  });

  describe("sendCampaign", () => {
    it("sends a personalized email from the campaign's sender to every subscribed contact", async () => {
      const ana = await addContact("ana@x.com", "Ana");
      await addContact("bob@x.com", "Bob");
      const campaign = await draft();

      const result = await service.sendCampaign(WS, campaign.id);

      expect(result).toEqual({ sent: 2, failed: 0, skipped: 0 });
      expect(mailer.sent.map((m) => m.to)).toEqual(["ana@x.com", "bob@x.com"]);

      const [first] = mailer.sent;
      expect(first.from).toBe('"Acme News" <news@acme.com>');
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

    it("escapes quotes in the sender name", async () => {
      sender = await senders.create({
        workspaceId: WS,
        domainId: "d1",
        email: "q@acme.com",
        name: 'Acme "Deals"',
        providerSenderId: "ocid.sender.2",
      });
      await addContact("ana@x.com");
      const campaign = await draft();

      await service.sendCampaign(WS, campaign.id);

      expect(mailer.sent[0].from).toBe('"Acme \\"Deals\\"" <q@acme.com>');
    });

    it("never sends to contacts of other workspaces", async () => {
      await addContact("other@x.com", null, "ws2");
      const campaign = await draft();

      expect(await service.sendCampaign(WS, campaign.id)).toEqual({ sent: 0, failed: 0, skipped: 0 });
    });

    it("skips unsubscribed contacts", async () => {
      const ana = await addContact("ana@x.com");
      await contacts.markUnsubscribed(ana.id, now);
      const campaign = await draft();

      const result = await service.sendCampaign(WS, campaign.id);

      expect(result.sent).toBe(0);
      expect(mailer.sent).toHaveLength(0);
    });

    it("marks the campaign as sent", async () => {
      const campaign = await draft();
      await service.sendCampaign(WS, campaign.id);
      expect(await campaigns.findById(campaign.id)).toMatchObject({ status: "sent", sentAt: now });
    });

    it("records each delivery", async () => {
      const ana = await addContact("ana@x.com");
      const campaign = await draft();

      await service.sendCampaign(WS, campaign.id);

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
      await addContact("bad@x.com");
      await addContact("ok@x.com");
      mailer.failFor("bad@x.com");
      const campaign = await draft();

      const result = await service.sendCampaign(WS, campaign.id);

      expect(result).toEqual({ sent: 1, failed: 1, skipped: 0 });
      expect(campaigns.deliveries.find((d) => d.status === "failed")?.error).toBe(
        "SMTP rejected bad@x.com",
      );
    });

    it("resumes a partially sent campaign without duplicating emails", async () => {
      const ana = await addContact("ana@x.com");
      await addContact("bob@x.com");
      const campaign = await draft();
      await campaigns.setStatus(campaign.id, "sending");
      await campaigns.recordDelivery({
        campaignId: campaign.id,
        contactId: ana.id,
        status: "sent",
        messageId: "<old@test>",
        error: null,
        at: now,
      });

      const result = await service.sendCampaign(WS, campaign.id);

      expect(result).toEqual({ sent: 1, failed: 0, skipped: 1 });
      expect(mailer.sent.map((m) => m.to)).toEqual(["bob@x.com"]);
    });

    it("refuses to send a campaign twice", async () => {
      const campaign = await draft();
      await service.sendCampaign(WS, campaign.id);
      await expect(service.sendCampaign(WS, campaign.id)).rejects.toThrow(ConflictError);
    });

    it("fails for an unknown campaign", async () => {
      await expect(service.sendCampaign(WS, "missing")).rejects.toThrow(NotFoundError);
    });

    it("fails for a campaign of another workspace", async () => {
      const campaign = await draft();
      await expect(service.sendCampaign("ws2", campaign.id)).rejects.toThrow(NotFoundError);
      expect(mailer.sent).toHaveLength(0);
    });
  });
});
