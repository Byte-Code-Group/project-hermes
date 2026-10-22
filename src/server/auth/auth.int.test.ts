import { describe, expect, it } from "vitest";
import { setupTestDb } from "@/test/db";
import { DrizzleWorkspaceRepository } from "../workspaces/drizzle-workspace-repository";
import { createWorkspaceService } from "../workspaces/workspace-service";
import { createAuth } from "./auth";

const db = setupTestDb();
const workspaces = createWorkspaceService({ workspaces: new DrizzleWorkspaceRepository(db) });
const auth = createAuth({
  db,
  secret: "x".repeat(32),
  baseURL: "http://localhost:3000",
  onUserCreated: (user) => workspaces.ensureWorkspace(user),
});

const credentials = { email: "ana@example.com", password: "correct-horse-battery", name: "Ana" };

describe("auth", () => {
  it("creates a personal workspace when a user signs up", async () => {
    const { user } = await auth.api.signUpEmail({ body: credentials });

    expect(await workspaces.getWorkspaceForUser(user.id)).toMatchObject({ name: "Ana's workspace" });
  });

  it("signs in with the right password", async () => {
    await auth.api.signUpEmail({ body: credentials });

    const result = await auth.api.signInEmail({
      body: { email: credentials.email, password: credentials.password },
    });

    expect(result.user.email).toBe("ana@example.com");
    expect(result.token).toEqual(expect.any(String));
  });

  it("rejects a wrong password", async () => {
    await auth.api.signUpEmail({ body: credentials });

    await expect(
      auth.api.signInEmail({ body: { email: credentials.email, password: "wrong-password" } }),
    ).rejects.toThrow();
  });

  it("rejects short passwords", async () => {
    await expect(
      auth.api.signUpEmail({ body: { ...credentials, password: "short" } }),
    ).rejects.toThrow();
  });
});
