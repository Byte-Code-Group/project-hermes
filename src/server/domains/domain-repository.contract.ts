import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError } from "../shared/errors";
import type { DomainRepository, NewDomain } from "./domain";

/** `createWorkspace` must persist a workspace the repository can reference. */
export function domainRepositoryContract(
  makeRepo: () => { domains: DomainRepository; createWorkspace: () => Promise<string> },
) {
  describe("DomainRepository contract", () => {
    let repo: DomainRepository;
    let createWorkspace: () => Promise<string>;

    const input = (workspaceId: string, name = "example.com"): NewDomain => ({
      workspaceId,
      name,
      providerDomainId: "ocid.domain",
      providerDkimId: "ocid.dkim",
      dkimRecordName: `sel._domainkey.${name}`,
      dkimRecordValue: "sel.dkim.oci.test",
    });

    beforeEach(() => {
      ({ domains: repo, createWorkspace } = makeRepo());
    });

    it("creates a pending domain", async () => {
      const ws = await createWorkspace();
      const domain = await repo.create(input(ws));

      expect(domain).toMatchObject({
        ...input(ws),
        status: "pending",
        dkimVerified: false,
        spfVerified: false,
        dmarcFound: false,
        lastCheckedAt: null,
        verifiedAt: null,
      });
      expect(await repo.findById(domain.id)).toEqual(domain);
      expect(await repo.findByName("example.com")).toEqual(domain);
    });

    it("rejects a name already claimed, even by another workspace", async () => {
      await repo.create(input(await createWorkspace()));
      await expect(repo.create(input(await createWorkspace()))).rejects.toThrow(ConflictError);
    });

    it("returns null when not found", async () => {
      expect(await repo.findById("00000000-0000-0000-0000-000000000000")).toBeNull();
      expect(await repo.findByName("nope.com")).toBeNull();
    });

    it("lists domains of a workspace by name", async () => {
      const ws = await createWorkspace();
      await repo.create(input(ws, "b.com"));
      await repo.create(input(ws, "a.com"));
      await repo.create(input(await createWorkspace(), "c.com"));

      expect((await repo.listByWorkspace(ws)).map((d) => d.name)).toEqual(["a.com", "b.com"]);
    });

    it("saves verification results", async () => {
      const domain = await repo.create(input(await createWorkspace()));
      const at = new Date("2026-01-01T00:00:00Z");
      const check = {
        status: "verified" as const,
        dkimVerified: true,
        spfVerified: true,
        dmarcFound: true,
        lastCheckedAt: at,
        verifiedAt: at,
      };

      await repo.saveCheck(domain.id, check);

      expect(await repo.findById(domain.id)).toMatchObject(check);
    });
  });
}
