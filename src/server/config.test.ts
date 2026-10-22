import { describe, expect, it } from "vitest";
import { loadConfig } from "./config";

const PEM = "-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----";

const env = {
  DATABASE_URL: "postgres://u:p@localhost:5432/db",
  APP_URL: "http://localhost:3000",
  BETTER_AUTH_SECRET: "b".repeat(32),
  UNSUBSCRIBE_SECRET: "a".repeat(32),
  OCI_SMTP_HOST: "smtp.email.sa-saopaulo-1.oci.oraclecloud.com",
  OCI_SMTP_PORT: "587",
  OCI_SMTP_USER: "user",
  OCI_SMTP_PASSWORD: "pass",
  OCI_TENANCY_OCID: "ocid1.tenancy.oc1..t",
  OCI_USER_OCID: "ocid1.user.oc1..u",
  OCI_FINGERPRINT: "aa:bb",
  OCI_PRIVATE_KEY: PEM,
  OCI_REGION: "sa-saopaulo-1",
  OCI_COMPARTMENT_OCID: "ocid1.compartment.oc1..c",
};

describe("loadConfig", () => {
  it("parses a valid environment", () => {
    expect(loadConfig(env)).toEqual({
      databaseUrl: env.DATABASE_URL,
      appUrl: env.APP_URL,
      authSecret: env.BETTER_AUTH_SECRET,
      unsubscribeSecret: env.UNSUBSCRIBE_SECRET,
      email: {
        driver: "oci",
        spfInclude: "rp.oracleemaildelivery.com",
        smtp: {
          host: env.OCI_SMTP_HOST,
          port: 587,
          user: "user",
          password: "pass",
        },
        oci: {
          tenancyId: env.OCI_TENANCY_OCID,
          userId: env.OCI_USER_OCID,
          fingerprint: "aa:bb",
          privateKey: PEM,
          passphrase: null,
          region: "sa-saopaulo-1",
          compartmentId: env.OCI_COMPARTMENT_OCID,
        },
      },
    });
  });

  it("does not require OCI settings with the dev email driver", () => {
    const base = {
      DATABASE_URL: env.DATABASE_URL,
      APP_URL: env.APP_URL,
      BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET,
      UNSUBSCRIBE_SECRET: env.UNSUBSCRIBE_SECRET,
    };
    expect(loadConfig({ ...base, EMAIL_DRIVER: "dev" }).email).toEqual({
      driver: "dev",
      spfInclude: "rp.oracleemaildelivery.com",
    });
  });

  it("rejects an unknown email driver", () => {
    expect(() => loadConfig({ ...env, EMAIL_DRIVER: "smtp" })).toThrow(/EMAIL_DRIVER/);
  });

  it("defaults the SMTP port to 587", () => {
    const { OCI_SMTP_PORT: _, ...rest } = env;
    expect(loadConfig(rest).email).toMatchObject({ smtp: { port: 587 } });
  });

  it("accepts a private key with escaped newlines (single-line env var)", () => {
    const config = loadConfig({ ...env, OCI_PRIVATE_KEY: PEM.replaceAll("\n", "\\n") });
    expect(config.email).toMatchObject({ oci: { privateKey: PEM } });
  });

  it("allows overriding the SPF include for other realms", () => {
    expect(loadConfig({ ...env, OCI_SPF_INCLUDE: "spf.example" }).email.spfInclude).toBe("spf.example");
  });

  it.each(["UNSUBSCRIBE_SECRET", "BETTER_AUTH_SECRET"])("rejects a short %s", (key) => {
    expect(() => loadConfig({ ...env, [key]: "short" })).toThrow(new RegExp(key));
  });

  it("lists every missing variable", () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL[\s\S]*OCI_SMTP_HOST[\s\S]*OCI_COMPARTMENT_OCID/);
  });
});
