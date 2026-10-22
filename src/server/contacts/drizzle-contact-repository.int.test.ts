import { setupTestDb } from "@/test/db";
import { contactRepositoryContract } from "./contact-repository.contract";
import { DrizzleContactRepository } from "./drizzle-contact-repository";

const db = setupTestDb();
contactRepositoryContract(() => new DrizzleContactRepository(db));
