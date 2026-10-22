import Link from "next/link";
import { Suspense } from "react";
import { requireWorkspace } from "@/server/session";
import { signOut } from "../(auth)/actions";

const NAV = [
  { href: "/campaigns", label: "Campaigns" },
  { href: "/contacts", label: "Contacts" },
  { href: "/domains", label: "Domains" },
  { href: "/senders", label: "Senders" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <Link href="/campaigns" className="text-lg font-semibold">
            Hermes
          </Link>
          <Suspense>
            <WorkspaceName />
          </Suspense>
        </div>
        <nav className="flex items-center gap-4 text-sm">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="hover:underline">
              {item.label}
            </Link>
          ))}
          <form action={signOut}>
            <button type="submit" className="text-zinc-500 hover:underline">
              Log out
            </button>
          </form>
        </nav>
      </header>
      <main>{children}</main>
    </div>
  );
}

async function WorkspaceName() {
  const { workspace } = await requireWorkspace();
  return <span className="text-sm text-zinc-500">{workspace.name}</span>;
}
