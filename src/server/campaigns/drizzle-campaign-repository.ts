import { and, desc, eq } from "drizzle-orm";
import type { Db } from "../db/client";
import { campaigns, deliveries } from "../db/schema";
import type {
  Campaign,
  CampaignRepository,
  CampaignStatus,
  DeliveryRecord,
  NewCampaign,
} from "./campaign";

export class DrizzleCampaignRepository implements CampaignRepository {
  constructor(private readonly db: Db) {}

  async create(input: NewCampaign): Promise<Campaign> {
    const [row] = await this.db.insert(campaigns).values(input).returning();
    return row;
  }

  async findById(id: string) {
    const [row] = await this.db.select().from(campaigns).where(eq(campaigns.id, id));
    return row ?? null;
  }

  list(workspaceId: string) {
    return this.db
      .select()
      .from(campaigns)
      .where(eq(campaigns.workspaceId, workspaceId))
      .orderBy(desc(campaigns.createdAt), desc(campaigns.id));
  }

  async setStatus(id: string, status: CampaignStatus, sentAt?: Date) {
    await this.db
      .update(campaigns)
      .set(sentAt ? { status, sentAt } : { status })
      .where(eq(campaigns.id, id));
  }

  async deliveredContactIds(campaignId: string) {
    const rows = await this.db
      .select({ contactId: deliveries.contactId })
      .from(deliveries)
      .where(and(eq(deliveries.campaignId, campaignId), eq(deliveries.status, "sent")));
    return new Set(rows.map((r) => r.contactId));
  }

  async recordDelivery(record: DeliveryRecord) {
    const { campaignId: _, contactId: __, ...changes } = record;
    await this.db
      .insert(deliveries)
      .values(record)
      .onConflictDoUpdate({ target: [deliveries.campaignId, deliveries.contactId], set: changes });
  }
}
