import type { EmailClient } from "oci-email";
import type { EmailProvisioner } from "./email-provisioner";

/** The subset of the OCI SDK client this adapter uses (lets tests pass a fake). */
export type OciEmailApi = Pick<
  EmailClient,
  "createEmailDomain" | "getEmailDomain" | "createDkim" | "getDkim" | "createSender"
>;

interface Options {
  api: OciEmailApi;
  compartmentId: string;
  maxAttempts?: number;
  intervalMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createOciEmailProvisioner({
  api,
  compartmentId,
  maxAttempts = 20,
  intervalMs = 1_500,
  sleep = defaultSleep,
}: Options): EmailProvisioner {
  /** OCI provisions resources asynchronously; poll until `done` returns a value. */
  async function poll<T>(what: string, fetch: () => Promise<T>, done: (value: T) => boolean): Promise<T> {
    let last: T | undefined;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      last = await fetch();
      if (done(last)) return last;
      await sleep(intervalMs);
    }
    throw new Error(`Timed out waiting for ${what} (last state: ${JSON.stringify(last)})`);
  }

  return {
    async createDomain(name) {
      const { emailDomain } = await api.createEmailDomain({
        createEmailDomainDetails: { name, compartmentId },
      });
      await poll(
        `email domain ${name}`,
        async () => (await api.getEmailDomain({ emailDomainId: emailDomain.id })).emailDomain.lifecycleState,
        (state) => state === "ACTIVE",
      );
      return { providerDomainId: emailDomain.id };
    },

    async createDkim(providerDomainId, selector) {
      const { dkim: created } = await api.createDkim({
        createDkimDetails: { name: selector, emailDomainId: providerDomainId },
      });
      const dkim = created.cnameRecordValue
        ? created
        : await poll(
            `DKIM ${selector} CNAME`,
            async () => (await api.getDkim({ dkimId: created.id })).dkim,
            (d) => Boolean(d.cnameRecordValue && d.dnsSubdomainName),
          );
      return {
        providerDkimId: created.id,
        recordName: dkim.dnsSubdomainName!,
        recordValue: dkim.cnameRecordValue!,
      };
    },

    async isDkimActive(providerDkimId) {
      const { dkim } = await api.getDkim({ dkimId: providerDkimId });
      return dkim.lifecycleState === "ACTIVE";
    },

    async createSender(email) {
      const { sender } = await api.createSender({
        createSenderDetails: { compartmentId, emailAddress: email },
      });
      return { providerSenderId: sender.id };
    },
  };
}
