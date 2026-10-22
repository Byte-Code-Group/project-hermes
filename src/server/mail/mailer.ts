export interface OutboundEmail {
  /** Formatted address, e.g. `"Acme" <news@acme.com>`. Must be an approved sender. */
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
}

export interface Mailer {
  send(email: OutboundEmail): Promise<{ messageId: string }>;
}
