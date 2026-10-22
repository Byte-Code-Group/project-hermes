"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { toActionError, type ActionState } from "@/server/shared/action-state";

export async function addDomain(_: ActionState, formData: FormData): Promise<ActionState> {
  const { workspace } = await requireWorkspace();
  let id: string;
  try {
    const domain = await getServices().domains.addDomain(workspace.id, String(formData.get("domain") ?? ""));
    id = domain.id;
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath("/domains");
  redirect(`/domains/${id}`);
}

export async function verifyDomain(id: string, _: ActionState): Promise<ActionState> {
  const { workspace } = await requireWorkspace();
  try {
    const domain = await getServices().domains.verifyDomain(workspace.id, id);
    revalidatePath(`/domains/${id}`);
    revalidatePath("/domains");
    return domain.status === "verified"
      ? { ok: true, message: `${domain.name} is verified. You can now add senders.` }
      : { ok: false, error: "Not verified yet. DNS changes can take a while to propagate." };
  } catch (error) {
    return toActionError(error);
  }
}
