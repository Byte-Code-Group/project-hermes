import { setupTestDb } from "@/test/db";
import { insertWorkspaceWithSender } from "@/test/factories";
import { DrizzleContactRepository } from "../contacts/drizzle-contact-repository";
import { campaignRepositoryContract } from "./campaign-repository.contract";
import { DrizzleCampaignRepository } from "./drizzle-campaign-repository";

const db = setupTestDb();
campaignRepositoryContract(() => ({
  campaigns: new DrizzleCampaignRepository(db),
  contacts: new DrizzleContactRepository(db),
  createWorkspaceWithSender: () => insertWorkspaceWithSender(db),
}));
