export interface Sender {
  id: string;
  workspaceId: string;
  domainId: string;
  email: string;
  name: string;
  providerSenderId: string;
  createdAt: Date;
}

export type NewSender = Omit<Sender, "id" | "createdAt">;

export interface SenderRepository {
  /** Throws ConflictError when the email is already registered. */
  create(input: NewSender): Promise<Sender>;
  findById(id: string): Promise<Sender | null>;
  findByEmail(email: string): Promise<Sender | null>;
  listByWorkspace(workspaceId: string): Promise<Sender[]>;
}
