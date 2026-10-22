import { Suspense } from "react";
import { ContactForm } from "@/components/contact-form";
import { Loading } from "@/components/loading";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { addContact } from "./actions";

export default function ContactsPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Contacts</h1>
      <ContactForm action={addContact} />
      <Suspense fallback={<Loading />}>
        <ContactsTable />
      </Suspense>
    </div>
  );
}

async function ContactsTable() {
  const { workspace } = await requireWorkspace();
  const contacts = await getServices().contacts.listContacts(workspace.id);

  return (
    <table className="w-full text-left text-sm">
      <thead className="border-b text-zinc-500">
        <tr>
          <th className="py-2">Email</th>
          <th>Name</th>
          <th>Status</th>
          <th>Added</th>
        </tr>
      </thead>
      <tbody>
        {contacts.map((c) => (
          <tr key={c.id} className="border-b last:border-0">
            <td className="py-2">{c.email}</td>
            <td>{[c.firstName, c.lastName].filter(Boolean).join(" ") || "—"}</td>
            <td>{c.status}</td>
            <td>{c.createdAt.toLocaleDateString()}</td>
          </tr>
        ))}
        {contacts.length === 0 && (
          <tr>
            <td colSpan={4} className="py-6 text-center text-zinc-500">
              No contacts yet.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
