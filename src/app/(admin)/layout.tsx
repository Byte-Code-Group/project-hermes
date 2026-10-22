import Link from "next/link";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8">
      <header className="flex items-center justify-between">
        <Link href="/campaigns" className="text-lg font-semibold">
          Hermes
        </Link>
        <nav className="flex gap-4 text-sm">
          <Link href="/campaigns" className="hover:underline">
            Campaigns
          </Link>
          <Link href="/contacts" className="hover:underline">
            Contacts
          </Link>
        </nav>
      </header>
      <main>{children}</main>
    </div>
  );
}
