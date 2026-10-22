import "server-only";
import * as oci from "oci-common";
import { EmailClient } from "oci-email";
import { createAuth } from "./auth/auth";
import { createCampaignService } from "./campaigns/campaign-service";
import { DrizzleCampaignRepository } from "./campaigns/drizzle-campaign-repository";
import { loadConfig } from "./config";
import { createContactService } from "./contacts/contact-service";
import { DrizzleContactRepository } from "./contacts/drizzle-contact-repository";
import { createDb } from "./db/client";
import { createDomainService } from "./domains/domain-service";
import { DrizzleDomainRepository } from "./domains/drizzle-domain-repository";
import { createDevDnsResolver, createDevEmailProvisioner, createLogMailer } from "./mail/dev/dev-email";
import { createNodeDnsResolver } from "./mail/node-dns-resolver";
import { createOciEmailProvisioner } from "./mail/oci-email-provisioner";
import { createOciSmtpMailer } from "./mail/oci-smtp-mailer";
import { DrizzleSenderRepository } from "./senders/drizzle-sender-repository";
import { createSenderService } from "./senders/sender-service";
import { DrizzleWorkspaceRepository } from "./workspaces/drizzle-workspace-repository";
import { createWorkspaceService } from "./workspaces/workspace-service";

type EmailConfig = ReturnType<typeof loadConfig>["email"];

function createOciEmailClient(config: Extract<EmailConfig, { driver: "oci" }>["oci"]) {
  const provider = new oci.SimpleAuthenticationDetailsProvider(
    config.tenancyId,
    config.userId,
    config.fingerprint,
    config.privateKey,
    config.passphrase,
    oci.Region.fromRegionId(config.region),
  );
  const client = new EmailClient({ authenticationDetailsProvider: provider });
  client.regionId = config.region;
  return client;
}

function createEmailAdapters(config: EmailConfig) {
  if (config.driver === "dev") {
    console.warn("[hermes] EMAIL_DRIVER=dev: emails are logged, domains auto-verify. Never use in production.");
    return {
      provisioner: createDevEmailProvisioner(),
      dns: createDevDnsResolver(config.spfInclude),
      mailer: createLogMailer(),
    };
  }
  return {
    provisioner: createOciEmailProvisioner({
      api: createOciEmailClient(config.oci),
      compartmentId: config.oci.compartmentId,
    }),
    dns: createNodeDnsResolver(),
    mailer: createOciSmtpMailer(config.smtp),
  };
}

// Composition root: the only place that knows about concrete adapters.
function build() {
  const config = loadConfig(process.env);
  const db = createDb(config.databaseUrl);

  const contactRepo = new DrizzleContactRepository(db);
  const domainRepo = new DrizzleDomainRepository(db);
  const senderRepo = new DrizzleSenderRepository(db);
  const { provisioner, dns, mailer } = createEmailAdapters(config.email);

  const workspaces = createWorkspaceService({ workspaces: new DrizzleWorkspaceRepository(db) });

  return {
    auth: createAuth({
      db,
      secret: config.authSecret,
      baseURL: config.appUrl,
      onUserCreated: (user) => workspaces.ensureWorkspace(user),
    }),
    workspaces,
    contacts: createContactService({
      contacts: contactRepo,
      unsubscribeSecret: config.unsubscribeSecret,
    }),
    domains: createDomainService({
      domains: domainRepo,
      provisioner,
      dns,
      spfInclude: config.email.spfInclude,
    }),
    senders: createSenderService({ senders: senderRepo, domains: domainRepo, provisioner }),
    campaigns: createCampaignService({
      campaigns: new DrizzleCampaignRepository(db),
      contacts: contactRepo,
      senders: senderRepo,
      mailer,
      appUrl: config.appUrl,
      unsubscribeSecret: config.unsubscribeSecret,
    }),
  };
}

let services: ReturnType<typeof build> | undefined;

export function getServices() {
  services ??= build();
  return services;
}
