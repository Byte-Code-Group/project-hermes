"use server";

import { getServices } from "@/server/services";
import type { ActionState } from "@/server/shared/action-state";

export async function confirmUnsubscribe(token: string, _: ActionState): Promise<ActionState> {
  const result = await getServices().contacts.unsubscribe(token);
  return result.ok
    ? { ok: true, message: `${result.email} has been unsubscribed.` }
    : { ok: false, error: "This unsubscribe link is invalid." };
}
