"use server";

import { revalidatePath } from "next/cache";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { toActionError, type ActionState } from "@/server/shared/action-state";

export async function addContact(_: ActionState, formData: FormData): Promise<ActionState> {
  const { workspace } = await requireWorkspace();
  try {
    const contact = await getServices().contacts.addContact(workspace.id, {
      email: String(formData.get("email") ?? ""),
      firstName: String(formData.get("firstName") ?? ""),
      lastName: String(formData.get("lastName") ?? ""),
    });
    revalidatePath("/contacts");
    return { ok: true, message: `${contact.email} added` };
  } catch (error) {
    return toActionError(error);
  }
}
