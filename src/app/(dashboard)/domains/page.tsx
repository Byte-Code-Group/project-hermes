import Link from "next/link";
import { Suspense } from "react";
import { DomainForm } from "@/components/domain-form";
import { Loading } from "@/components/loading";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { addDomain } from "./actions";

export default function DomainsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Domains</h1>
        <p className="text-sm text-zinc-600">
          Add the domain you send from, then publish the DNS records we show you.
        </p>
      </div>
      <DomainForm action={addDomain} />
      <Suspense fallback={<Loading />}>
        <DomainList />
      </Suspense>
    </div>
  );
}

async function DomainList() {
  const { workspace } = await requireWorkspace();
  const domains = await getServices().domains.listDomains(workspace.id);

  return (
    <ul className="divide-y rounded-md border bg-white">
      {domains.map((d) => (
        <li key={d.id}>
          <Link href={`/domains/${d.id}`} className="flex justify-between p-4 hover:bg-zinc-50">
            <span className="font-medium">{d.name}</span>
            <span className={d.status === "verified" ? "text-sm text-emerald-700" : "text-sm text-amber-700"}>
              {d.status}
            </span>
          </Link>
        </li>
      ))}
      {domains.length === 0 && <li className="p-6 text-center text-zinc-500">No domains yet.</li>}
    </ul>
  );
}
