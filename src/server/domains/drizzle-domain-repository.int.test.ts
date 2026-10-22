import { setupTestDb } from "@/test/db";
import { insertWorkspace } from "@/test/factories";
import { domainRepositoryContract } from "./domain-repository.contract";
import { DrizzleDomainRepository } from "./drizzle-domain-repository";

const db = setupTestDb();
domainRepositoryContract(() => ({
  domains: new DrizzleDomainRepository(db),
  createWorkspace: () => insertWorkspace(db),
}));
