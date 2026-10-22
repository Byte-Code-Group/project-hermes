export type ContactStatus = "subscribed" | "unsubscribed";

export interface Contact {
  id: string;
  workspaceId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: ContactStatus;
  createdAt: Date;
  unsubscribedAt: Date | null;
}

export interface NewContact {
  workspaceId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
}

export interface ContactRepository {
  /** Throws ConflictError when the email already exists in the workspace. */
  create(input: NewContact): Promise<Contact>;
  findById(id: string): Promise<Contact | null>;
  findByEmail(workspaceId: string, email: string): Promise<Contact | null>;
  list(workspaceId: string): Promise<Contact[]>;
  listSubscribed(workspaceId: string): Promise<Contact[]>;
  markUnsubscribed(id: string, at: Date): Promise<void>;
}
