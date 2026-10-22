import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { buttonClass } from "@/components/ui";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";

export default function CampaignsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Campaigns</h1>
        <Link href="/campaigns/new" className={buttonClass}>
          New campaign
        </Link>
      </div>
      <Suspense fallback={<Loading />}>
        <CampaignList />
      </Suspense>
    </div>
  );
}

async function CampaignList() {
  const { workspace } = await requireWorkspace();
  const { campaigns: campaignService, senders: senderService } = getServices();
  const [campaigns, senders] = await Promise.all([
    campaignService.listCampaigns(workspace.id),
    senderService.listSenders(workspace.id),
  ]);

  if (senders.length === 0) {
    return (
      <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm">
        <p className="font-medium">Set up sending first</p>
        <ol className="mt-2 list-decimal pl-5 text-zinc-700">
          <li>
            <Link href="/domains" className="underline">Add and verify your domain</Link> (DKIM + SPF).
          </li>
          <li>
            <Link href="/senders" className="underline">Add a sender address</Link> on that domain.
          </li>
        </ol>
      </div>
    );
  }

  return (
    <ul className="divide-y rounded-md border bg-white">
      {campaigns.map((c) => (
        <li key={c.id}>
          <Link href={`/campaigns/${c.id}`} className="flex justify-between p-4 hover:bg-zinc-50">
            <span>
              <span className="font-medium">{c.name}</span>
              <span className="ml-2 text-sm text-zinc-500">{c.subject}</span>
            </span>
            <span className="text-sm text-zinc-500">{c.status}</span>
          </Link>
        </li>
      ))}
      {campaigns.length === 0 && <li className="p-6 text-center text-zinc-500">No campaigns yet.</li>}
    </ul>
  );
}
