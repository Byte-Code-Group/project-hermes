import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { DnsRecord } from "@/server/domains/dns-records";
import { DnsRecordsTable } from "./dns-records-table";

const records: DnsRecord[] = [
  { purpose: "DKIM", type: "CNAME", host: "sel._domainkey.x.com", value: "sel.dkim.oci", required: true, ok: true },
  { purpose: "SPF", type: "TXT", host: "x.com", value: "v=spf1 include:rp ~all", required: true, ok: false },
  { purpose: "DMARC", type: "TXT", host: "_dmarc.x.com", value: "v=DMARC1; p=none;", required: false, ok: false },
];

describe("DnsRecordsTable", () => {
  it("shows each record with its status", () => {
    render(<DnsRecordsTable records={records} />);
    const rows = screen.getAllByRole("row").slice(1);

    expect(within(rows[0]).getByText("sel._domainkey.x.com")).toBeInTheDocument();
    expect(within(rows[0]).getByText("sel.dkim.oci")).toBeInTheDocument();
    expect(within(rows[0]).getByText(/verified/i)).toBeInTheDocument();
    expect(within(rows[1]).getByText(/pending/i)).toBeInTheDocument();
    expect(within(rows[2]).getByText(/recommended/i)).toBeInTheDocument();
  });
});
