import { randomUUID } from "node:crypto";
import type { Db } from "@/server/db/client";
import { user } from "@/server/db/schema";
import { DrizzleDomainRepository } from "@/server/domains/drizzle-domain-repository";
import { DrizzleSenderRepository } from "@/server/senders/drizzle-sender-repository";
import { DrizzleWorkspaceRepository } from "@/server/workspaces/drizzle-workspace-repository";

export async function insertUser(db: Db): Promise<string> {
  const id = randomUUID();
  await db.insert(user).values({ id, name: "Test User", email: `${id}@test.local` });
  return id;
}

export async function insertWorkspace(db: Db): Promise<string> {
  const workspace = await new DrizzleWorkspaceRepository(db).createWithOwner(
    "Test workspace",
    await insertUser(db),
  );
  return workspace.id;
}

let domainCounter = 0;

/** Workspace with a verified domain and one sender, for tests that need a full chain. */
export async function insertWorkspaceWithSender(db: Db) {
  const workspaceId = await insertWorkspace(db);
  const name = `d${++domainCounter}-${workspaceId.slice(0, 8)}.example.com`;
  const domain = await new DrizzleDomainRepository(db).create({
    workspaceId,
    name,
    providerDomainId: "d",
    providerDkimId: "k",
    dkimRecordName: "n",
    dkimRecordValue: "v",
  });
  const sender = await new DrizzleSenderRepository(db).create({
    workspaceId,
    domainId: domain.id,
    email: `news@${name}`,
    name: "News",
    providerSenderId: "s",
  });
  return { workspaceId, senderId: sender.id };
}
