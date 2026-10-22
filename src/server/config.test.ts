import { describe, expect, it } from "vitest";
import { loadConfig } from "./config";

const env = {
  DATABASE_URL: "postgres://u:p@localhost:5432/db",
  APP_URL: "http://localhost:3000",
  UNSUBSCRIBE_SECRET: "a".repeat(32),
  OCI_SMTP_HOST: "smtp.email.sa-saopaulo-1.oci.oraclecloud.com",
  OCI_SMTP_PORT: "587",
  OCI_SMTP_USER: "user",
  OCI_SMTP_PASSWORD: "pass",
  MAIL_FROM: "Hermes <no-reply@example.com>",
};

describe("loadConfig", () => {
  it("parses a valid environment", () => {
    expect(loadConfig(env)).toEqual({
      databaseUrl: env.DATABASE_URL,
      appUrl: env.APP_URL,
      unsubscribeSecret: env.UNSUBSCRIBE_SECRET,
      smtp: {
        host: env.OCI_SMTP_HOST,
        port: 587,
        user: "user",
        password: "pass",
        from: env.MAIL_FROM,
      },
    });
  });

  it("defaults the SMTP port to 587", () => {
    const { OCI_SMTP_PORT: _, ...rest } = env;
    expect(loadConfig(rest).smtp.port).toBe(587);
  });

  it("rejects a short unsubscribe secret", () => {
    expect(() => loadConfig({ ...env, UNSUBSCRIBE_SECRET: "short" })).toThrow(/UNSUBSCRIBE_SECRET/);
  });

  it("lists every missing variable", () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL[\s\S]*OCI_SMTP_HOST/);
  });
});
