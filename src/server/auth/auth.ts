import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import type { Db } from "../db/client";
import * as schema from "../db/schema";

interface Options {
  db: Db;
  secret: string;
  baseURL: string;
  /** Called once per new user, e.g. to provision their workspace. */
  onUserCreated: (user: { id: string; name: string }) => Promise<unknown>;
}

export function createAuth({ db, secret, baseURL, onUserCreated }: Options) {
  return betterAuth({
    secret,
    baseURL,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            await onUserCreated(user);
          },
        },
      },
    },
    // Lets server actions set the session cookie.
    plugins: [nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;
