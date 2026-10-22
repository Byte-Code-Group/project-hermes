import { setupTestDb } from "@/test/db";
import { insertWorkspace } from "@/test/factories";
import { contactRepositoryContract } from "./contact-repository.contract";
import { DrizzleContactRepository } from "./drizzle-contact-repository";

const db = setupTestDb();
contactRepositoryContract(() => ({
  contacts: new DrizzleContactRepository(db),
  createWorkspace: () => insertWorkspace(db),
}));
