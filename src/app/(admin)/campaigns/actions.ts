"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServices } from "@/server/services";
import { toActionError, type ActionState } from "@/server/shared/action-state";

export async function createCampaign(_: ActionState, formData: FormData): Promise<ActionState> {
  let id: string;
  try {
    const campaign = await getServices().campaigns.createCampaign({
      name: String(formData.get("name") ?? ""),
      subject: String(formData.get("subject") ?? ""),
      html: String(formData.get("html") ?? ""),
      text: String(formData.get("text") ?? ""),
    });
    id = campaign.id;
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath("/campaigns");
  redirect(`/campaigns/${id}`);
}

export async function sendCampaign(id: string, _: ActionState): Promise<ActionState> {
  try {
    const { sent, failed, skipped } = await getServices().campaigns.sendCampaign(id);
    revalidatePath(`/campaigns/${id}`);
    revalidatePath("/campaigns");
    return { ok: true, message: `Sent ${sent}, failed ${failed}, skipped ${skipped}.` };
  } catch (error) {
    return toActionError(error);
  }
}
