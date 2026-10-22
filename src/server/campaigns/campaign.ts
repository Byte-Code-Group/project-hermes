export type CampaignStatus = "draft" | "sending" | "sent";

export interface Campaign {
  id: string;
  workspaceId: string;
  senderId: string;
  name: string;
  subject: string;
  html: string;
  text: string;
  status: CampaignStatus;
  createdAt: Date;
  sentAt: Date | null;
}

export interface NewCampaign {
  workspaceId: string;
  senderId: string;
  name: string;
  subject: string;
  html: string;
  text: string;
}

export type DeliveryStatus = "sent" | "failed";

export interface DeliveryRecord {
  campaignId: string;
  contactId: string;
  status: DeliveryStatus;
  messageId: string | null;
  error: string | null;
  at: Date;
}

export interface CampaignRepository {
  create(input: NewCampaign): Promise<Campaign>;
  findById(id: string): Promise<Campaign | null>;
  list(workspaceId: string): Promise<Campaign[]>;
  setStatus(id: string, status: CampaignStatus, sentAt?: Date): Promise<void>;
  /** Contact ids that already received this campaign successfully. */
  deliveredContactIds(campaignId: string): Promise<Set<string>>;
  /** Upserts the delivery for (campaignId, contactId). */
  recordDelivery(record: DeliveryRecord): Promise<void>;
}
