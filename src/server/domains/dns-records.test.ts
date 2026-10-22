import { describe, expect, it } from "vitest";
import { hasDmarc, hasSpfInclude, requiredDnsRecords } from "./dns-records";

describe("requiredDnsRecords", () => {
  it("lists DKIM, SPF and DMARC records with their check state", () => {
    const records = requiredDnsRecords(
      {
        name: "example.com",
        dkimRecordName: "hermes-1._domainkey.example.com",
        dkimRecordValue: "hermes-1.example.com.dkim.oci.test",
        dkimVerified: true,
        spfVerified: false,
        dmarcFound: false,
      },
      "rp.oracleemaildelivery.com",
    );

    expect(records).toEqual([
      {
        purpose: "DKIM",
        type: "CNAME",
        host: "hermes-1._domainkey.example.com",
        value: "hermes-1.example.com.dkim.oci.test",
        required: true,
        ok: true,
      },
      {
        purpose: "SPF",
        type: "TXT",
        host: "example.com",
        value: "v=spf1 include:rp.oracleemaildelivery.com ~all",
        required: true,
        ok: false,
      },
      {
        purpose: "DMARC",
        type: "TXT",
        host: "_dmarc.example.com",
        value: "v=DMARC1; p=none;",
        required: false,
        ok: false,
      },
    ]);
  });
});

describe("hasSpfInclude", () => {
  const include = "rp.oracleemaildelivery.com";

  it("accepts an SPF record that includes OCI among other mechanisms", () => {
    expect(hasSpfInclude(["v=spf1 include:_spf.google.com include:rp.oracleemaildelivery.com ~all"], include)).toBe(true);
  });

  it("is case-insensitive", () => {
    expect(hasSpfInclude(["V=SPF1 INCLUDE:RP.ORACLEEMAILDELIVERY.COM -all"], include)).toBe(true);
  });

  it("ignores non-SPF TXT records", () => {
    expect(hasSpfInclude(["google-site-verification=include:rp.oracleemaildelivery.com"], include)).toBe(false);
  });

  it("rejects SPF without the include", () => {
    expect(hasSpfInclude(["v=spf1 include:_spf.google.com ~all"], include)).toBe(false);
  });

  it("does not match a longer hostname", () => {
    expect(hasSpfInclude(["v=spf1 include:rp.oracleemaildelivery.com.evil.io ~all"], include)).toBe(false);
  });
});

describe("hasDmarc", () => {
  it("detects a DMARC policy", () => {
    expect(hasDmarc(["v=DMARC1; p=quarantine"])).toBe(true);
  });

  it("returns false otherwise", () => {
    expect(hasDmarc([])).toBe(false);
    expect(hasDmarc(["something else"])).toBe(false);
  });
});
