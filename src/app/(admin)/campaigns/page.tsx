import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { buttonClass } from "@/components/ui";
import { getServices } from "@/server/services";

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
  await connection();
  const campaigns = await getServices().campaigns.listCampaigns();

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
