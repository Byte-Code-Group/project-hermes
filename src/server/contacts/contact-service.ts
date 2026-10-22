import { ConflictError } from "../shared/errors";
import type { Contact, ContactRepository } from "./contact";
import { parseEmail } from "./email";
import { verifyUnsubscribeToken } from "./unsubscribe-token";

export interface AddContactInput {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
}

export type UnsubscribeResult = { ok: true; email: string } | { ok: false };

interface Deps {
  contacts: ContactRepository;
  unsubscribeSecret: string;
  now?: () => Date;
}

function optionalName(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function createContactService({ contacts, unsubscribeSecret, now = () => new Date() }: Deps) {
  return {
    async addContact(workspaceId: string, input: AddContactInput): Promise<Contact> {
      const email = parseEmail(input.email);
      if (await contacts.findByEmail(workspaceId, email)) {
        throw new ConflictError(`Contact ${email} already exists`);
      }
      return contacts.create({
        workspaceId,
        email,
        firstName: optionalName(input.firstName),
        lastName: optionalName(input.lastName),
      });
    },

    listContacts(workspaceId: string): Promise<Contact[]> {
      return contacts.list(workspaceId);
    },

    async unsubscribe(token: string): Promise<UnsubscribeResult> {
      const contactId = verifyUnsubscribeToken(token, unsubscribeSecret);
      if (!contactId) return { ok: false };

      const contact = await contacts.findById(contactId);
      if (!contact) return { ok: false };

      if (contact.status !== "unsubscribed") {
        await contacts.markUnsubscribed(contact.id, now());
      }
      return { ok: true, email: contact.email };
    },
  };
}

export type ContactService = ReturnType<typeof createContactService>;
