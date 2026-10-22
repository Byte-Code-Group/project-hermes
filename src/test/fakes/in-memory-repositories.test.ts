import { campaignRepositoryContract } from "@/server/campaigns/campaign-repository.contract";
import { contactRepositoryContract } from "@/server/contacts/contact-repository.contract";
import { InMemoryCampaignRepository } from "./in-memory-campaign-repository";
import { InMemoryContactRepository } from "./in-memory-contact-repository";

contactRepositoryContract(() => new InMemoryContactRepository());
campaignRepositoryContract(() => ({
  campaigns: new InMemoryCampaignRepository(),
  contacts: new InMemoryContactRepository(),
}));
