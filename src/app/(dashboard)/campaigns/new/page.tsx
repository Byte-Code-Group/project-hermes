import Link from "next/link";
import { Suspense } from "react";
import { CampaignForm } from "@/components/campaign-form";
import { Loading } from "@/components/loading";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { createCampaign } from "../actions";

export default function NewCampaignPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New campaign</h1>
      <Suspense fallback={<Loading />}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  const { workspace } = await requireWorkspace();
  const senders = await getServices().senders.listSenders(workspace.id);

  if (senders.length === 0) {
    return (
      <p className="text-sm text-zinc-600">
        <Link href="/senders" className="underline">Add a sender</Link> before creating a campaign.
      </p>
    );
  }
  return (
    <CampaignForm
      action={createCampaign}
      senders={senders.map((s) => ({ id: s.id, label: `"${s.name}" <${s.email}>` }))}
    />
  );
}
