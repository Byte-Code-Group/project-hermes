import { describe, expect, it, vi } from "vitest";
import { createOciEmailProvisioner, type OciEmailApi } from "./oci-email-provisioner";

const compartmentId = "ocid1.compartment.test";

function fakeApi(overrides: Partial<OciEmailApi> = {}): OciEmailApi {
  return {
    createEmailDomain: vi.fn().mockResolvedValue({ emailDomain: { id: "dom1", lifecycleState: "CREATING" } }),
    getEmailDomain: vi.fn().mockResolvedValue({ emailDomain: { id: "dom1", lifecycleState: "ACTIVE" } }),
    createDkim: vi.fn().mockResolvedValue({
      dkim: {
        id: "dkim1",
        lifecycleState: "CREATING",
        dnsSubdomainName: "sel._domainkey.example.com",
        cnameRecordValue: "sel.example.com.dkim.oci.test",
      },
    }),
    getDkim: vi.fn().mockResolvedValue({ dkim: { id: "dkim1", lifecycleState: "ACTIVE" } }),
    createSender: vi.fn().mockResolvedValue({ sender: { id: "snd1" } }),
    ...overrides,
  } as OciEmailApi;
}

const noSleep = async () => {};

describe("OCI email provisioner", () => {
  it("creates the email domain in the configured compartment and waits until it is active", async () => {
    const getEmailDomain = vi
      .fn()
      .mockResolvedValueOnce({ emailDomain: { lifecycleState: "CREATING" } })
      .mockResolvedValueOnce({ emailDomain: { lifecycleState: "ACTIVE" } });
    const api = fakeApi({ getEmailDomain });
    const provisioner = createOciEmailProvisioner({ api, compartmentId, sleep: noSleep });

    expect(await provisioner.createDomain("example.com")).toEqual({ providerDomainId: "dom1" });
    expect(api.createEmailDomain).toHaveBeenCalledWith({
      createEmailDomainDetails: { name: "example.com", compartmentId },
    });
    expect(getEmailDomain).toHaveBeenCalledTimes(2);
  });

  it("gives up when the domain never becomes active", async () => {
    const api = fakeApi({
      getEmailDomain: vi.fn().mockResolvedValue({ emailDomain: { lifecycleState: "FAILED" } }),
    });
    const provisioner = createOciEmailProvisioner({ api, compartmentId, sleep: noSleep, maxAttempts: 3 });

    await expect(provisioner.createDomain("example.com")).rejects.toThrow(/example\.com.*FAILED/);
  });

  it("creates a DKIM key and returns the CNAME to publish", async () => {
    const api = fakeApi();
    const provisioner = createOciEmailProvisioner({ api, compartmentId, sleep: noSleep });

    expect(await provisioner.createDkim("dom1", "sel")).toEqual({
      providerDkimId: "dkim1",
      recordName: "sel._domainkey.example.com",
      recordValue: "sel.example.com.dkim.oci.test",
    });
    expect(api.createDkim).toHaveBeenCalledWith({ createDkimDetails: { name: "sel", emailDomainId: "dom1" } });
  });

  it("polls the DKIM until OCI publishes the CNAME value", async () => {
    const api = fakeApi({
      createDkim: vi.fn().mockResolvedValue({ dkim: { id: "dkim1", lifecycleState: "CREATING" } }),
      getDkim: vi
        .fn()
        .mockResolvedValueOnce({ dkim: { id: "dkim1" } })
        .mockResolvedValueOnce({
          dkim: { id: "dkim1", dnsSubdomainName: "sel._domainkey.x.com", cnameRecordValue: "v.oci" },
        }),
    });
    const provisioner = createOciEmailProvisioner({ api, compartmentId, sleep: noSleep });

    expect(await provisioner.createDkim("dom1", "sel")).toMatchObject({ recordValue: "v.oci" });
  });

  it.each([
    ["ACTIVE", true],
    ["NEEDS_ATTENTION", false],
    ["CREATING", false],
  ])("reports DKIM %s as active=%s", async (state, expected) => {
    const api = fakeApi({ getDkim: vi.fn().mockResolvedValue({ dkim: { lifecycleState: state } }) });
    const provisioner = createOciEmailProvisioner({ api, compartmentId, sleep: noSleep });

    expect(await provisioner.isDkimActive("dkim1")).toBe(expected);
    expect(api.getDkim).toHaveBeenCalledWith({ dkimId: "dkim1" });
  });

  it("creates an approved sender", async () => {
    const api = fakeApi();
    const provisioner = createOciEmailProvisioner({ api, compartmentId, sleep: noSleep });

    expect(await provisioner.createSender("news@example.com")).toEqual({ providerSenderId: "snd1" });
    expect(api.createSender).toHaveBeenCalledWith({
      createSenderDetails: { compartmentId, emailAddress: "news@example.com" },
    });
  });
});
