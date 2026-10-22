import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { SendCampaignButton } from "@/components/send-campaign-button";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { sendCampaign } from "../actions";

export default function CampaignPage({ params }: PageProps<"/campaigns/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <CampaignDetail params={params} />
    </Suspense>
  );
}

async function CampaignDetail({ params }: Pick<PageProps<"/campaigns/[id]">, "params">) {
  const { id } = await params;
  const { workspace } = await requireWorkspace();
  const campaign = await getServices().campaigns.getCampaign(workspace.id, id);
  if (!campaign) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{campaign.name}</h1>
        <p className="text-sm text-zinc-500">
          {campaign.status}
          {campaign.sentAt && ` · sent ${campaign.sentAt.toLocaleString()}`}
        </p>
      </div>
      {campaign.status !== "sent" && (
        <SendCampaignButton action={sendCampaign.bind(null, campaign.id)} />
      )}
      <section className="flex flex-col gap-2">
        <h2 className="font-medium">Subject</h2>
        <p className="rounded-md border bg-white p-3 text-sm">{campaign.subject}</p>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-medium">HTML preview</h2>
        {/* Sandboxed iframe: campaign HTML never runs scripts in the dashboard origin. */}
        <iframe
          title="HTML preview"
          sandbox=""
          srcDoc={campaign.html}
          className="h-96 w-full rounded-md border bg-white"
        />
      </section>
    </div>
  );
}
