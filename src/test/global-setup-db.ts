import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import type { TestProject } from "vitest/node";
import { createDb } from "@/server/db/client";
import { runMigrations } from "@/server/db/migrate";

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

let container: StartedPostgreSqlContainer | undefined;

// Uses TEST_DATABASE_URL when set (e.g. CI service container), otherwise
// spins up a throwaway Postgres with Testcontainers.
export async function setup(project: TestProject) {
  let databaseUrl = process.env.TEST_DATABASE_URL;
  if (!databaseUrl) {
    container = await new PostgreSqlContainer("postgres:17-alpine").start();
    databaseUrl = container.getConnectionUri();
  }

  const db = createDb(databaseUrl);
  await runMigrations(db);
  await db.$client.end();

  project.provide("databaseUrl", databaseUrl);
}

export async function teardown() {
  await container?.stop();
}
