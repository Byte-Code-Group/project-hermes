import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DnsRecordsTable } from "@/components/dns-records-table";
import { Loading } from "@/components/loading";
import { VerifyDomainButton } from "@/components/verify-domain-button";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { NotFoundError } from "@/server/shared/errors";
import { verifyDomain } from "../actions";

export default function DomainPage({ params }: PageProps<"/domains/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <DomainDetail params={params} />
    </Suspense>
  );
}

async function DomainDetail({ params }: Pick<PageProps<"/domains/[id]">, "params">) {
  const { id } = await params;
  const { workspace } = await requireWorkspace();
  const { domain, records } = await getServices()
    .domains.getDomain(workspace.id, id)
    .catch((error) => (error instanceof NotFoundError ? notFound() : Promise.reject(error)));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{domain.name}</h1>
        <p className="text-sm text-zinc-500">
          {domain.status}
          {domain.lastCheckedAt && ` · last checked ${domain.lastCheckedAt.toLocaleString()}`}
        </p>
      </div>
      <p className="text-sm text-zinc-600">
        Add these records at your DNS provider. If you already have an SPF record, add the{" "}
        <code>include:</code> to it instead of creating a second one.
      </p>
      <DnsRecordsTable records={records} />
      <VerifyDomainButton action={verifyDomain.bind(null, domain.id)} />
    </div>
  );
}
