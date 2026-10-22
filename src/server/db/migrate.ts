import { migrate } from "drizzle-orm/node-postgres/migrator";
import path from "node:path";
import type { Db } from "./client";

export function runMigrations(db: Db) {
  return migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
}
