export type ContactStatus = "subscribed" | "unsubscribed";

export interface Contact {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: ContactStatus;
  createdAt: Date;
  unsubscribedAt: Date | null;
}

export interface NewContact {
  email: string;
  firstName: string | null;
  lastName: string | null;
}

export interface ContactRepository {
  /** Throws ConflictError when the email already exists. */
  create(input: NewContact): Promise<Contact>;
  findById(id: string): Promise<Contact | null>;
  findByEmail(email: string): Promise<Contact | null>;
  list(): Promise<Contact[]>;
  listSubscribed(): Promise<Contact[]>;
  markUnsubscribed(id: string, at: Date): Promise<void>;
}
