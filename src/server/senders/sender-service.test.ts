import { beforeEach, describe, expect, it } from "vitest";
import { FakeEmailProvisioner } from "@/test/fakes/fake-email-provisioner";
import { InMemoryDomainRepository } from "@/test/fakes/in-memory-domain-repository";
import { InMemorySenderRepository } from "@/test/fakes/in-memory-sender-repository";
import { ConflictError, NotFoundError, ValidationError } from "../shared/errors";
import { createSenderService } from "./sender-service";

describe("sender service", () => {
  let senders: InMemorySenderRepository;
  let domains: InMemoryDomainRepository;
  let provisioner: FakeEmailProvisioner;
  let service: ReturnType<typeof createSenderService>;

  async function addDomain(workspaceId: string, name: string, verified: boolean) {
    const domain = await domains.create({
      workspaceId,
      name,
      providerDomainId: "d",
      providerDkimId: "k",
      dkimRecordName: "n",
      dkimRecordValue: "v",
    });
    if (verified) {
      await domains.saveCheck(domain.id, {
        status: "verified",
        dkimVerified: true,
        spfVerified: true,
        dmarcFound: false,
        lastCheckedAt: new Date(),
        verifiedAt: new Date(),
      });
    }
    return domain;
  }

  beforeEach(() => {
    senders = new InMemorySenderRepository();
    domains = new InMemoryDomainRepository();
    provisioner = new FakeEmailProvisioner();
    service = createSenderService({ senders, domains, provisioner });
  });

  describe("addSender", () => {
    it("approves the address at the provider and stores it", async () => {
      const domain = await addDomain("ws1", "example.com", true);

      const sender = await service.addSender("ws1", { email: "News@Example.com", name: " Acme News " });

      expect(provisioner.senders).toEqual(["news@example.com"]);
      expect(sender).toMatchObject({
        workspaceId: "ws1",
        domainId: domain.id,
        email: "news@example.com",
        name: "Acme News",
        providerSenderId: expect.stringMatching(/^ocid\.sender/),
      });
    });

    it("requires a display name", async () => {
      await addDomain("ws1", "example.com", true);
      await expect(service.addSender("ws1", { email: "news@example.com", name: " " })).rejects.toThrow(
        ValidationError,
      );
    });

    it("requires the domain to belong to the workspace", async () => {
      await addDomain("ws2", "example.com", true);
      await expect(
        service.addSender("ws1", { email: "news@example.com", name: "News" }),
      ).rejects.toThrow(/add and verify example\.com/i);
    });

    it("requires the domain to be verified", async () => {
      await addDomain("ws1", "example.com", false);
      await expect(
        service.addSender("ws1", { email: "news@example.com", name: "News" }),
      ).rejects.toThrow(/example\.com is not verified/i);
      expect(provisioner.senders).toEqual([]);
    });

    it("rejects a duplicate address", async () => {
      await addDomain("ws1", "example.com", true);
      await service.addSender("ws1", { email: "news@example.com", name: "News" });
      await expect(
        service.addSender("ws1", { email: "news@example.com", name: "News" }),
      ).rejects.toThrow(ConflictError);
      expect(provisioner.senders).toHaveLength(1);
    });
  });

  it("lists only the workspace's senders", async () => {
    await addDomain("ws1", "a.com", true);
    await addDomain("ws2", "b.com", true);
    await service.addSender("ws1", { email: "x@a.com", name: "A" });
    await service.addSender("ws2", { email: "x@b.com", name: "B" });

    expect((await service.listSenders("ws1")).map((s) => s.email)).toEqual(["x@a.com"]);
  });

  describe("getSender", () => {
    it("returns a sender of the workspace", async () => {
      await addDomain("ws1", "a.com", true);
      const sender = await service.addSender("ws1", { email: "x@a.com", name: "A" });
      expect(await service.getSender("ws1", sender.id)).toEqual(sender);
    });

    it("hides senders of other workspaces", async () => {
      await addDomain("ws1", "a.com", true);
      const sender = await service.addSender("ws1", { email: "x@a.com", name: "A" });
      await expect(service.getSender("ws2", sender.id)).rejects.toThrow(NotFoundError);
    });
  });
});
