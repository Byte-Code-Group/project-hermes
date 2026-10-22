import { describe, expect, it, vi } from "vitest";
import { createNodeDnsResolver } from "./node-dns-resolver";

function dnsError(code: string) {
  return Object.assign(new Error(code), { code });
}

describe("node DNS resolver", () => {
  it("joins TXT record chunks", async () => {
    const resolveTxt = vi.fn().mockResolvedValue([["v=spf1 include:a", ".com ~all"], ["other"]]);
    const resolver = createNodeDnsResolver({ resolveTxt });

    expect(await resolver.resolveTxt("example.com")).toEqual(["v=spf1 include:a.com ~all", "other"]);
  });

  it.each(["ENODATA", "ENOTFOUND"])("returns no records on %s", async (code) => {
    const resolver = createNodeDnsResolver({ resolveTxt: vi.fn().mockRejectedValue(dnsError(code)) });
    expect(await resolver.resolveTxt("example.com")).toEqual([]);
  });

  it("propagates other failures", async () => {
    const resolver = createNodeDnsResolver({ resolveTxt: vi.fn().mockRejectedValue(dnsError("ETIMEOUT")) });
    await expect(resolver.resolveTxt("example.com")).rejects.toThrow("ETIMEOUT");
  });
});
