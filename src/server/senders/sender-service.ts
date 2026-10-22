import { parseEmail } from "../contacts/email";
import type { DomainRepository } from "../domains/domain";
import type { EmailProvisioner } from "../mail/email-provisioner";
import { ConflictError, NotFoundError, ValidationError } from "../shared/errors";
import type { Sender, SenderRepository } from "./sender";

interface Deps {
  senders: SenderRepository;
  domains: DomainRepository;
  provisioner: EmailProvisioner;
}

export function createSenderService({ senders, domains, provisioner }: Deps) {
  return {
    async addSender(workspaceId: string, input: { email: string; name: string }): Promise<Sender> {
      const email = parseEmail(input.email);
      const name = input.name.trim();
      if (!name) throw new ValidationError("Sender name is required");

      const domainName = email.split("@")[1];
      const domain = await domains.findByName(domainName);
      if (!domain || domain.workspaceId !== workspaceId) {
        throw new ValidationError(`Add and verify ${domainName} before using it as a sender`);
      }
      if (domain.status !== "verified") {
        throw new ValidationError(`${domainName} is not verified yet`);
      }
      if (await senders.findByEmail(email)) {
        throw new ConflictError(`Sender ${email} already exists`);
      }

      const { providerSenderId } = await provisioner.createSender(email);
      return senders.create({ workspaceId, domainId: domain.id, email, name, providerSenderId });
    },

    listSenders(workspaceId: string): Promise<Sender[]> {
      return senders.listByWorkspace(workspaceId);
    },

    async getSender(workspaceId: string, id: string): Promise<Sender> {
      const sender = await senders.findById(id);
      if (!sender || sender.workspaceId !== workspaceId) throw new NotFoundError("Sender not found");
      return sender;
    },
  };
}

export type SenderService = ReturnType<typeof createSenderService>;
