import nodemailer, { type Transporter } from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import type { Mailer } from "./mailer";

export interface OciSmtpConfig {
  /** e.g. smtp.email.sa-saopaulo-1.oci.oraclecloud.com */
  host: string;
  port: number;
  /** SMTP credential username generated in the OCI console. */
  user: string;
  password: string;
  /** Must be an approved sender in OCI Email Delivery. */
  from: string;
}

export function ociTransportOptions(config: OciSmtpConfig): SMTPTransport.Options {
  const implicitTls = config.port === 465;
  return {
    host: config.host,
    port: config.port,
    secure: implicitTls,
    // OCI only accepts encrypted connections; force STARTTLS when not on 465.
    requireTLS: !implicitTls,
    auth: { user: config.user, pass: config.password },
    pool: true,
  };
}

export function createOciSmtpMailer(
  config: OciSmtpConfig,
  transport: Transporter = nodemailer.createTransport(ociTransportOptions(config)),
): Mailer {
  return {
    async send(email) {
      const info = await transport.sendMail({
        from: config.from,
        to: email.to,
        subject: email.subject,
        html: email.html,
        text: email.text,
        headers: email.headers,
      });
      return { messageId: info.messageId };
    },
  };
}
