import nodemailer from "nodemailer";
import { describe, expect, it, vi } from "vitest";
import { createOciSmtpMailer, ociTransportOptions } from "./oci-smtp-mailer";

const config = {
  host: "smtp.email.sa-saopaulo-1.oci.oraclecloud.com",
  port: 587,
  user: "ocid1.user..@ocid1.tenancy..",
  password: "pw",
  from: "Hermes <no-reply@example.com>",
};

describe("ociTransportOptions", () => {
  it("uses STARTTLS on port 587", () => {
    expect(ociTransportOptions(config)).toMatchObject({
      host: config.host,
      port: 587,
      secure: false,
      requireTLS: true,
      auth: { user: config.user, pass: config.password },
    });
  });

  it("uses implicit TLS on port 465", () => {
    expect(ociTransportOptions({ ...config, port: 465 })).toMatchObject({
      secure: true,
      requireTLS: false,
    });
  });
});

describe("createOciSmtpMailer", () => {
  it("sends through the transport with the configured sender", async () => {
    const transport = nodemailer.createTransport({ jsonTransport: true });
    const sendMail = vi.spyOn(transport, "sendMail");
    const mailer = createOciSmtpMailer(config, transport);

    const { messageId } = await mailer.send({
      to: "ana@example.com",
      subject: "Hi",
      html: "<p>Hi</p>",
      text: "Hi",
      headers: { "List-Unsubscribe": "<https://x/u>" },
    });

    expect(messageId).toMatch(/^<.+>$/);
    expect(sendMail).toHaveBeenCalledWith({
      from: config.from,
      to: "ana@example.com",
      subject: "Hi",
      html: "<p>Hi</p>",
      text: "Hi",
      headers: { "List-Unsubscribe": "<https://x/u>" },
    });
  });
});
