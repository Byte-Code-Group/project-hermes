"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServices } from "@/server/services";
import { toActionError, type ActionState } from "@/server/shared/action-state";

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "");
}

async function run(fn: () => Promise<unknown>): Promise<ActionState> {
  try {
    await fn();
  } catch (error) {
    if (error instanceof APIError) return { ok: false, error: error.message };
    return toActionError(error);
  }
  redirect("/campaigns");
}

export async function signUp(_: ActionState, formData: FormData): Promise<ActionState> {
  return run(async () =>
    getServices().auth.api.signUpEmail({
      body: {
        name: field(formData, "name"),
        email: field(formData, "email"),
        password: field(formData, "password"),
      },
      headers: await headers(),
    }),
  );
}

export async function signIn(_: ActionState, formData: FormData): Promise<ActionState> {
  return run(async () =>
    getServices().auth.api.signInEmail({
      body: { email: field(formData, "email"), password: field(formData, "password") },
      headers: await headers(),
    }),
  );
}

export async function signOut() {
  await getServices().auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
