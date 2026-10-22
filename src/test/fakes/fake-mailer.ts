import type { Mailer, OutboundEmail } from "@/server/mail/mailer";

export class FakeMailer implements Mailer {
  readonly sent: OutboundEmail[] = [];
  private readonly failing = new Set<string>();

  failFor(address: string) {
    this.failing.add(address);
  }

  async send(email: OutboundEmail) {
    if (this.failing.has(email.to)) {
      throw new Error(`SMTP rejected ${email.to}`);
    }
    this.sent.push(email);
    return { messageId: `<fake-${this.sent.length}@test>` };
  }
}
