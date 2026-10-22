import type { DnsRecord } from "@/server/domains/dns-records";

function Status({ record }: { record: DnsRecord }) {
  if (record.ok) return <span className="text-emerald-700">Verified</span>;
  if (!record.required) return <span className="text-zinc-500">Recommended</span>;
  return <span className="text-amber-700">Pending</span>;
}

export function DnsRecordsTable({ records }: { records: DnsRecord[] }) {
  return (
    <div className="overflow-x-auto rounded-md border bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b text-zinc-500">
          <tr>
            <th className="p-3">Purpose</th>
            <th className="p-3">Type</th>
            <th className="p-3">Host / Name</th>
            <th className="p-3">Value</th>
            <th className="p-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.purpose} className="border-b align-top last:border-0">
              <td className="p-3 font-medium">{record.purpose}</td>
              <td className="p-3">{record.type}</td>
              <td className="p-3 font-mono text-xs break-all">{record.host}</td>
              <td className="p-3 font-mono text-xs break-all">{record.value}</td>
              <td className="p-3">
                <Status record={record} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
