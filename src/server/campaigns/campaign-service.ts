import type { Contact, ContactRepository } from "../contacts/contact";
import { signUnsubscribeToken } from "../contacts/unsubscribe-token";
import type { Mailer, OutboundEmail } from "../mail/mailer";
import type { Sender, SenderRepository } from "../senders/sender";
import { ConflictError, NotFoundError, ValidationError } from "../shared/errors";
import type { Campaign, CampaignRepository } from "./campaign";
import { renderTemplate } from "./template";

export interface SendResult {
  sent: number;
  failed: number;
  /** Recipients that already received this campaign in a previous run. */
  skipped: number;
}

export interface CampaignInput {
  senderId: string;
  name: string;
  subject: string;
  html: string;
  text: string;
}

interface Deps {
  campaigns: CampaignRepository;
  contacts: ContactRepository;
  senders: SenderRepository;
  mailer: Mailer;
  appUrl: string;
  unsubscribeSecret: string;
  now?: () => Date;
}

const REQUIRED_FIELDS = ["name", "subject", "html"] as const;

function formatAddress(sender: Sender): string {
  return `"${sender.name.replace(/["\\]/g, "\\$&")}" <${sender.email}>`;
}

export function createCampaignService({
  campaigns,
  contacts,
  senders,
  mailer,
  appUrl,
  unsubscribeSecret,
  now = () => new Date(),
}: Deps) {
  async function findOwnedSender(workspaceId: string, senderId: string): Promise<Sender | null> {
    const sender = senderId ? await senders.findById(senderId) : null;
    return sender?.workspaceId === workspaceId ? sender : null;
  }

  function buildEmail(campaign: Campaign, from: string, contact: Contact): OutboundEmail {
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
      from,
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
    async createCampaign(workspaceId: string, input: CampaignInput): Promise<Campaign> {
      for (const field of REQUIRED_FIELDS) {
        if (!input[field].trim()) throw new ValidationError(`Campaign ${field} is required`);
      }
      if (!(await findOwnedSender(workspaceId, input.senderId))) {
        throw new ValidationError("Choose a sender for this campaign");
      }
      return campaigns.create({
        workspaceId,
        senderId: input.senderId,
        name: input.name.trim(),
        subject: input.subject.trim(),
        html: input.html,
        text: input.text,
      });
    },

    listCampaigns(workspaceId: string): Promise<Campaign[]> {
      return campaigns.list(workspaceId);
    },

    async getCampaign(workspaceId: string, id: string): Promise<Campaign | null> {
      const campaign = await campaigns.findById(id);
      return campaign?.workspaceId === workspaceId ? campaign : null;
    },

    async sendCampaign(workspaceId: string, id: string): Promise<SendResult> {
      const campaign = await campaigns.findById(id);
      if (!campaign || campaign.workspaceId !== workspaceId) {
        throw new NotFoundError(`Campaign ${id} not found`);
      }
      if (campaign.status === "sent") throw new ConflictError(`Campaign ${id} was already sent`);

      const sender = await findOwnedSender(workspaceId, campaign.senderId);
      if (!sender) throw new ValidationError("The campaign's sender no longer exists");
      const from = formatAddress(sender);

      await campaigns.setStatus(id, "sending");

      const [recipients, delivered] = await Promise.all([
        contacts.listSubscribed(workspaceId),
        campaigns.deliveredContactIds(id),
      ]);
      const result: SendResult = { sent: 0, failed: 0, skipped: 0 };

      for (const contact of recipients) {
        if (delivered.has(contact.id)) {
          result.skipped++;
          continue;
        }
        try {
          const { messageId } = await mailer.send(buildEmail(campaign, from, contact));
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
