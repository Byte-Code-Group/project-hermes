"use server";

import { revalidatePath } from "next/cache";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { toActionError, type ActionState } from "@/server/shared/action-state";

export async function addSender(_: ActionState, formData: FormData): Promise<ActionState> {
  const { workspace } = await requireWorkspace();
  try {
    const sender = await getServices().senders.addSender(workspace.id, {
      email: String(formData.get("email") ?? ""),
      name: String(formData.get("name") ?? ""),
    });
    revalidatePath("/senders");
    return { ok: true, message: `${sender.email} added` };
  } catch (error) {
    return toActionError(error);
  }
}
