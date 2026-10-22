import { setupTestDb } from "@/test/db";
import { insertWorkspace } from "@/test/factories";
import { DrizzleDomainRepository } from "../domains/drizzle-domain-repository";
import { DrizzleSenderRepository } from "./drizzle-sender-repository";
import { senderRepositoryContract } from "./sender-repository.contract";

const db = setupTestDb();
let n = 0;
senderRepositoryContract(() => ({
  senders: new DrizzleSenderRepository(db),
  createDomain: async () => {
    const workspaceId = await insertWorkspace(db);
    const domain = await new DrizzleDomainRepository(db).create({
      workspaceId,
      name: `d${++n}.example.com`,
      providerDomainId: "d",
      providerDkimId: "k",
      dkimRecordName: "n",
      dkimRecordValue: "v",
    });
    return { workspaceId, domainId: domain.id };
  },
}));
