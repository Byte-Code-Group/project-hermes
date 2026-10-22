import { expect, it } from "vitest";
import { createAuth } from "@/server/auth/auth";
import { createCampaignService } from "@/server/campaigns/campaign-service";
import { DrizzleCampaignRepository } from "@/server/campaigns/drizzle-campaign-repository";
import { createContactService } from "@/server/contacts/contact-service";
import { DrizzleContactRepository } from "@/server/contacts/drizzle-contact-repository";
import { createDomainService } from "@/server/domains/domain-service";
import { DrizzleDomainRepository } from "@/server/domains/drizzle-domain-repository";
import { DrizzleSenderRepository } from "@/server/senders/drizzle-sender-repository";
import { createSenderService } from "@/server/senders/sender-service";
import { DrizzleWorkspaceRepository } from "@/server/workspaces/drizzle-workspace-repository";
import { createWorkspaceService } from "@/server/workspaces/workspace-service";
import { setupTestDb } from "@/test/db";
import { FakeDnsResolver } from "@/test/fakes/fake-dns-resolver";
import { FakeEmailProvisioner } from "@/test/fakes/fake-email-provisioner";
import { FakeMailer } from "@/test/fakes/fake-mailer";

const db = setupTestDb();
const SPF = "rp.oracleemaildelivery.com";
const SECRET = "u".repeat(32);

it("takes a new customer from sign-up to a delivered campaign", async () => {
  const provisioner = new FakeEmailProvisioner();
  const dns = new FakeDnsResolver();
  const mailer = new FakeMailer();
  const contactRepo = new DrizzleContactRepository(db);
  const domainRepo = new DrizzleDomainRepository(db);
  const senderRepo = new DrizzleSenderRepository(db);

  const workspaces = createWorkspaceService({ workspaces: new DrizzleWorkspaceRepository(db) });
  const auth = createAuth({
    db,
    secret: "a".repeat(32),
    baseURL: "http://localhost:3000",
    onUserCreated: (user) => workspaces.ensureWorkspace(user),
  });
  const contacts = createContactService({ contacts: contactRepo, unsubscribeSecret: SECRET });
  const domains = createDomainService({ domains: domainRepo, provisioner, dns, spfInclude: SPF });
  const senders = createSenderService({ senders: senderRepo, domains: domainRepo, provisioner });
  const campaigns = createCampaignService({
    campaigns: new DrizzleCampaignRepository(db),
    contacts: contactRepo,
    senders: senderRepo,
    mailer,
    appUrl: "https://hermes.test",
    unsubscribeSecret: SECRET,
  });

  // 1. Sign up -> personal workspace
  const { user } = await auth.api.signUpEmail({
    body: { name: "Ana", email: "ana@acme.com", password: "supersecret1" },
  });
  const workspace = (await workspaces.getWorkspaceForUser(user.id))!;

  // 2. Add domain -> DNS records to publish
  const domain = await domains.addDomain(workspace.id, "acme.com");
  const { records } = await domains.getDomain(workspace.id, domain.id);
  expect(records.find((r) => r.purpose === "SPF")?.value).toContain(SPF);

  // 3. Sender is refused until the domain verifies
  await expect(senders.addSender(workspace.id, { email: "news@acme.com", name: "Acme" })).rejects.toThrow(
    /not verified/,
  );

  // 4. Customer publishes DNS -> verification passes
  provisioner.activeDkims.add(domain.providerDkimId);
  dns.set("acme.com", `v=spf1 include:${SPF} ~all`);
  expect(await domains.verifyDomain(workspace.id, domain.id)).toMatchObject({ status: "verified" });

  // 5. Sender, contacts, campaign, send
  const sender = await senders.addSender(workspace.id, { email: "news@acme.com", name: "Acme" });
  await contacts.addContact(workspace.id, { email: "bia@example.com", firstName: "Bia" });
  await contacts.addContact(workspace.id, { email: "caio@example.com", firstName: "Caio" });
  const campaign = await campaigns.createCampaign(workspace.id, {
    senderId: sender.id,
    name: "Launch",
    subject: "Oi {{firstName}}",
    html: "<p>Oi {{firstName}}</p>",
    text: "Oi {{firstName}}",
  });

  expect(await campaigns.sendCampaign(workspace.id, campaign.id)).toEqual({ sent: 2, failed: 0, skipped: 0 });
  expect(mailer.sent.map((m) => [m.from, m.to, m.subject])).toEqual([
    ['"Acme" <news@acme.com>', "bia@example.com", "Oi Bia"],
    ['"Acme" <news@acme.com>', "caio@example.com", "Oi Caio"],
  ]);
  expect(await campaigns.getCampaign(workspace.id, campaign.id)).toMatchObject({ status: "sent" });
});
