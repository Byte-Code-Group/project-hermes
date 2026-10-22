import { randomUUID } from "node:crypto";
import type {
  Campaign,
  CampaignRepository,
  CampaignStatus,
  DeliveryRecord,
  NewCampaign,
} from "@/server/campaigns/campaign";

export class InMemoryCampaignRepository implements CampaignRepository {
  readonly items: Campaign[] = [];
  readonly deliveries: DeliveryRecord[] = [];

  async create(input: NewCampaign): Promise<Campaign> {
    const campaign: Campaign = {
      id: randomUUID(),
      ...input,
      status: "draft",
      createdAt: new Date(),
      sentAt: null,
    };
    this.items.push(campaign);
    return { ...campaign };
  }

  async findById(id: string) {
    const found = this.items.find((c) => c.id === id);
    return found ? { ...found } : null;
  }

  async list(workspaceId: string) {
    return this.items
      .filter((c) => c.workspaceId === workspaceId)
      .map((c) => ({ ...c }))
      .reverse();
  }

  async setStatus(id: string, status: CampaignStatus, sentAt?: Date) {
    const found = this.items.find((c) => c.id === id);
    if (found) {
      found.status = status;
      if (sentAt) found.sentAt = sentAt;
    }
  }

  async deliveredContactIds(campaignId: string) {
    return new Set(
      this.deliveries
        .filter((d) => d.campaignId === campaignId && d.status === "sent")
        .map((d) => d.contactId),
    );
  }

  async recordDelivery(record: DeliveryRecord) {
    const index = this.deliveries.findIndex(
      (d) => d.campaignId === record.campaignId && d.contactId === record.contactId,
    );
    if (index >= 0) this.deliveries[index] = record;
    else this.deliveries.push(record);
  }
}
