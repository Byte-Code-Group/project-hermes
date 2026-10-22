import { sql } from "drizzle-orm";
import { afterAll, beforeEach, inject } from "vitest";
import { createDb, type Db } from "@/server/db/client";

/** Shared connection for an integration test file; tables are wiped before each test. */
export function setupTestDb(): Db {
  const db = createDb(inject("databaseUrl"));

  beforeEach(async () => {
    await db.execute(sql`TRUNCATE deliveries, campaigns, contacts, senders, domains, workspace_members, workspaces, "session", "account", "verification", "user" CASCADE`);
  });

  afterAll(async () => {
    await db.$client.end();
  });

  return db;
}
