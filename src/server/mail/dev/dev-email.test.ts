import { describe, expect, it, vi } from "vitest";
import { hasSpfInclude } from "@/server/domains/dns-records";
import { createDevDnsResolver, createDevEmailProvisioner, createLogMailer } from "./dev-email";

describe("dev email driver", () => {
  it("provisions domains whose DKIM is immediately active", async () => {
    const provisioner = createDevEmailProvisioner();
    const { providerDomainId } = await provisioner.createDomain("acme.com");
    const dkim = await provisioner.createDkim(providerDomainId, "sel");

    expect(dkim.recordName).toBe("sel._domainkey.acme.com");
    expect(await provisioner.isDkimActive(dkim.providerDkimId)).toBe(true);
    expect((await provisioner.createSender("a@acme.com")).providerSenderId).toMatch(/^dev\./);
  });

  it("answers DNS as if every domain were configured", async () => {
    const dns = createDevDnsResolver("rp.oracleemaildelivery.com");
    expect(hasSpfInclude(await dns.resolveTxt("acme.com"), "rp.oracleemaildelivery.com")).toBe(true);
    expect(await dns.resolveTxt("_dmarc.acme.com")).toEqual(["v=DMARC1; p=none;"]);
  });

  it("logs emails instead of sending them", async () => {
    const log = vi.fn();
    const mailer = createLogMailer(log);

    const { messageId } = await mailer.send({ from: "a@x.com", to: "b@x.com", subject: "Hi", html: "", text: "Hello" });

    expect(messageId).toMatch(/^<dev-.+>$/);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("b@x.com"));
  });
});
