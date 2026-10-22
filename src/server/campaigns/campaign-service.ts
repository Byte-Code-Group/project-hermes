import type { Contact, ContactRepository } from "../contacts/contact";
import { signUnsubscribeToken } from "../contacts/unsubscribe-token";
import type { Mailer, OutboundEmail } from "../mail/mailer";
import { ConflictError, NotFoundError, ValidationError } from "../shared/errors";
import type { Campaign, CampaignRepository, NewCampaign } from "./campaign";
import { renderTemplate } from "./template";

export interface SendResult {
  sent: number;
  failed: number;
  /** Recipients that already received this campaign in a previous run. */
  skipped: number;
}

interface Deps {
  campaigns: CampaignRepository;
  contacts: ContactRepository;
  mailer: Mailer;
  appUrl: string;
  unsubscribeSecret: string;
  now?: () => Date;
}

const REQUIRED_FIELDS = ["name", "subject", "html"] as const;

export function createCampaignService({
  campaigns,
  contacts,
  mailer,
  appUrl,
  unsubscribeSecret,
  now = () => new Date(),
}: Deps) {
  function buildEmail(campaign: Campaign, contact: Contact): OutboundEmail {
    const token = encodeURIComponent(signUnsubscribeToken(contact.id, unsubscribeSecret));
    const unsubscribeUrl = new URL(`/unsubscribe/${token}`, appUrl).toString();
    const oneClickUrl = new URL(`/api/unsubscribe/${token}`, appUrl).toString();
    const data = {
      email: contact.email,
      firstName: contact.firstName,
      lastName: contact.lastName,
      unsubscribeUrl,
    };
    return {
      to: contact.email,
      subject: renderTemplate(campaign.subject, data),
      html: renderTemplate(campaign.html, data, { html: true }),
      text: renderTemplate(campaign.text, data),
      headers: {
        // RFC 8058 one-click unsubscribe, required by Gmail/Yahoo bulk sender rules.
        "List-Unsubscribe": `<${oneClickUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    };
  }

  return {
    async createCampaign(input: NewCampaign): Promise<Campaign> {
      for (const field of REQUIRED_FIELDS) {
        if (!input[field].trim()) throw new ValidationError(`Campaign ${field} is required`);
      }
      return campaigns.create({
        name: input.name.trim(),
        subject: input.subject.trim(),
        html: input.html,
        text: input.text,
      });
    },

    listCampaigns(): Promise<Campaign[]> {
      return campaigns.list();
    },

    getCampaign(id: string): Promise<Campaign | null> {
      return campaigns.findById(id);
    },

    async sendCampaign(id: string): Promise<SendResult> {
      const campaign = await campaigns.findById(id);
      if (!campaign) throw new NotFoundError(`Campaign ${id} not found`);
      if (campaign.status === "sent") throw new ConflictError(`Campaign ${id} was already sent`);

      await campaigns.setStatus(id, "sending");

      const [recipients, delivered] = await Promise.all([
        contacts.listSubscribed(),
        campaigns.deliveredContactIds(id),
      ]);
      const result: SendResult = { sent: 0, failed: 0, skipped: 0 };

      for (const contact of recipients) {
        if (delivered.has(contact.id)) {
          result.skipped++;
          continue;
        }
        try {
          const { messageId } = await mailer.send(buildEmail(campaign, contact));
          await campaigns.recordDelivery({
            campaignId: id,
            contactId: contact.id,
            status: "sent",
            messageId,
            error: null,
            at: now(),
          });
          result.sent++;
        } catch (error) {
          await campaigns.recordDelivery({
            campaignId: id,
            contactId: contact.id,
            status: "failed",
            messageId: null,
            error: error instanceof Error ? error.message : String(error),
            at: now(),
          });
          result.failed++;
        }
      }

      await campaigns.setStatus(id, "sent", now());
      return result;
    },
  };
}

export type CampaignService = ReturnType<typeof createCampaignService>;
