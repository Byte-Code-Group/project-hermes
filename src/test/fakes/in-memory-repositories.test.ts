import { randomUUID } from "node:crypto";
import { campaignRepositoryContract } from "@/server/campaigns/campaign-repository.contract";
import { contactRepositoryContract } from "@/server/contacts/contact-repository.contract";
import { domainRepositoryContract } from "@/server/domains/domain-repository.contract";
import { senderRepositoryContract } from "@/server/senders/sender-repository.contract";
import { workspaceRepositoryContract } from "@/server/workspaces/workspace-repository.contract";
import { InMemoryCampaignRepository } from "./in-memory-campaign-repository";
import { InMemoryContactRepository } from "./in-memory-contact-repository";
import { InMemoryDomainRepository } from "./in-memory-domain-repository";
import { InMemorySenderRepository } from "./in-memory-sender-repository";
import { InMemoryWorkspaceRepository } from "./in-memory-workspace-repository";

// The in-memory fakes have no foreign keys, so fixtures are just fresh ids.
const id = async () => randomUUID();

workspaceRepositoryContract(() => ({ workspaces: new InMemoryWorkspaceRepository(), createUser: id }));
contactRepositoryContract(() => ({ contacts: new InMemoryContactRepository(), createWorkspace: id }));
domainRepositoryContract(() => ({ domains: new InMemoryDomainRepository(), createWorkspace: id }));
senderRepositoryContract(() => ({
  senders: new InMemorySenderRepository(),
  createDomain: async () => ({ workspaceId: randomUUID(), domainId: randomUUID() }),
}));
campaignRepositoryContract(() => ({
  campaigns: new InMemoryCampaignRepository(),
  contacts: new InMemoryContactRepository(),
  createWorkspaceWithSender: async () => ({ workspaceId: randomUUID(), senderId: randomUUID() }),
}));
