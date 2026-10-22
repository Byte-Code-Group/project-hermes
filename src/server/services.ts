import "server-only";
import { DrizzleCampaignRepository } from "./campaigns/drizzle-campaign-repository";
import { createCampaignService } from "./campaigns/campaign-service";
import { loadConfig } from "./config";
import { createContactService } from "./contacts/contact-service";
import { DrizzleContactRepository } from "./contacts/drizzle-contact-repository";
import { createDb } from "./db/client";
import { createOciSmtpMailer } from "./mail/oci-smtp-mailer";

// Composition root: the only place that knows about concrete adapters.
function build() {
  const config = loadConfig(process.env);
  const db = createDb(config.databaseUrl);
  const contacts = new DrizzleContactRepository(db);
  const campaigns = new DrizzleCampaignRepository(db);
  const mailer = createOciSmtpMailer(config.smtp);

  return {
    contacts: createContactService({ contacts, unsubscribeSecret: config.unsubscribeSecret }),
    campaigns: createCampaignService({
      campaigns,
      contacts,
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
