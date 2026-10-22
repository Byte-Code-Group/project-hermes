import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { SenderForm } from "@/components/sender-form";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { addSender } from "./actions";

export default function SendersPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Senders</h1>
        <p className="text-sm text-zinc-600">Addresses your campaigns are sent from.</p>
      </div>
      <Suspense fallback={<Loading />}>
        <Senders />
      </Suspense>
    </div>
  );
}

async function Senders() {
  const { workspace } = await requireWorkspace();
  const { domains, senders } = getServices();
  const [domainList, senderList] = await Promise.all([
    domains.listDomains(workspace.id),
    senders.listSenders(workspace.id),
  ]);
  const verified = domainList.filter((d) => d.status === "verified").map((d) => d.name);

  return (
    <>
      <SenderForm action={addSender} verifiedDomains={verified} />
      <ul className="divide-y rounded-md border bg-white">
        {senderList.map((s) => (
          <li key={s.id} className="flex justify-between p-4">
            <span className="font-medium">{s.name}</span>
            <span className="text-sm text-zinc-500">{s.email}</span>
          </li>
        ))}
        {senderList.length === 0 && <li className="p-6 text-center text-zinc-500">No senders yet.</li>}
      </ul>
    </>
  );
}
