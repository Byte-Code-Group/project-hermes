import { beforeEach, describe, expect, it } from "vitest";
import { FakeDnsResolver } from "@/test/fakes/fake-dns-resolver";
import { FakeEmailProvisioner } from "@/test/fakes/fake-email-provisioner";
import { InMemoryDomainRepository } from "@/test/fakes/in-memory-domain-repository";
import { ConflictError, NotFoundError, ValidationError } from "../shared/errors";
import { createDomainService } from "./domain-service";

const SPF_INCLUDE = "rp.oracleemaildelivery.com";
const now = new Date("2026-03-04T10:00:00Z");

describe("domain service", () => {
  let domains: InMemoryDomainRepository;
  let provisioner: FakeEmailProvisioner;
  let dns: FakeDnsResolver;
  let service: ReturnType<typeof createDomainService>;

  beforeEach(() => {
    domains = new InMemoryDomainRepository();
    provisioner = new FakeEmailProvisioner();
    dns = new FakeDnsResolver();
    service = createDomainService({ domains, provisioner, dns, spfInclude: SPF_INCLUDE, now: () => now });
  });

  describe("addDomain", () => {
    it("registers the domain at the provider and stores the DKIM record", async () => {
      const domain = await service.addDomain("ws1", "Example.com");

      expect(provisioner.domains).toEqual(["example.com"]);
      expect(domain).toMatchObject({
        workspaceId: "ws1",
        name: "example.com",
        status: "pending",
        dkimRecordName: "hermes-20260304._domainkey.example.com",
        dkimRecordValue: "hermes-20260304.example.com.dkim.oci.test",
      });
    });

    it("rejects an invalid domain before calling the provider", async () => {
      await expect(service.addDomain("ws1", "not a domain")).rejects.toThrow(ValidationError);
      expect(provisioner.domains).toEqual([]);
    });

    it("rejects a domain already claimed by any workspace", async () => {
      await service.addDomain("ws1", "example.com");
      await expect(service.addDomain("ws2", "EXAMPLE.com")).rejects.toThrow(ConflictError);
      expect(provisioner.domains).toEqual(["example.com"]);
    });
  });

  describe("getDomain", () => {
    it("returns the domain with the DNS records to publish", async () => {
      const { id } = await service.addDomain("ws1", "example.com");

      const result = await service.getDomain("ws1", id);

      expect(result.domain.id).toBe(id);
      expect(result.records.map((r) => r.purpose)).toEqual(["DKIM", "SPF", "DMARC"]);
    });

    it("hides domains of other workspaces", async () => {
      const { id } = await service.addDomain("ws1", "example.com");
      await expect(service.getDomain("ws2", id)).rejects.toThrow(NotFoundError);
    });
  });

  describe("verifyDomain", () => {
    it("stays pending while DNS is not configured", async () => {
      const { id } = await service.addDomain("ws1", "example.com");

      const domain = await service.verifyDomain("ws1", id);

      expect(domain).toMatchObject({
        status: "pending",
        dkimVerified: false,
        spfVerified: false,
        dmarcFound: false,
        lastCheckedAt: now,
        verifiedAt: null,
      });
    });

    it("verifies once DKIM is active and SPF includes the provider", async () => {
      const { id, providerDkimId } = await service.addDomain("ws1", "example.com");
      provisioner.activeDkims.add(providerDkimId);
      dns.set("example.com", `v=spf1 include:${SPF_INCLUDE} ~all`);

      const domain = await service.verifyDomain("ws1", id);

      expect(domain).toMatchObject({ status: "verified", dkimVerified: true, spfVerified: true, verifiedAt: now });
    });

    it("does not require DMARC but reports it", async () => {
      const { id, providerDkimId } = await service.addDomain("ws1", "example.com");
      provisioner.activeDkims.add(providerDkimId);
      dns.set("example.com", `v=spf1 include:${SPF_INCLUDE} ~all`);
      dns.set("_dmarc.example.com", "v=DMARC1; p=none");

      expect(await service.verifyDomain("ws1", id)).toMatchObject({ status: "verified", dmarcFound: true });
    });

    it("keeps the domain pending when only DKIM passes", async () => {
      const { id, providerDkimId } = await service.addDomain("ws1", "example.com");
      provisioner.activeDkims.add(providerDkimId);

      expect(await service.verifyDomain("ws1", id)).toMatchObject({ status: "pending", dkimVerified: true });
    });

    it("keeps the original verification date on later checks", async () => {
      const { id, providerDkimId } = await service.addDomain("ws1", "example.com");
      provisioner.activeDkims.add(providerDkimId);
      dns.set("example.com", `v=spf1 include:${SPF_INCLUDE} ~all`);
      await service.verifyDomain("ws1", id);

      const later = createDomainService({
        domains,
        provisioner,
        dns,
        spfInclude: SPF_INCLUDE,
        now: () => new Date("2026-05-01T00:00:00Z"),
      });

      expect(await later.verifyDomain("ws1", id)).toMatchObject({ verifiedAt: now });
    });

    it("hides domains of other workspaces", async () => {
      const { id } = await service.addDomain("ws1", "example.com");
      await expect(service.verifyDomain("ws2", id)).rejects.toThrow(NotFoundError);
    });
  });

  it("lists only the workspace's domains", async () => {
    await service.addDomain("ws1", "a.com");
    await service.addDomain("ws2", "b.com");
    expect((await service.listDomains("ws1")).map((d) => d.name)).toEqual(["a.com"]);
  });
});
