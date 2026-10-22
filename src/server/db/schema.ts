import {
  boolean,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

export const memberRole = pgEnum("member_role", ["owner", "member"]);
export const contactStatus = pgEnum("contact_status", ["subscribed", "unsubscribed"]);
export const campaignStatus = pgEnum("campaign_status", ["draft", "sending", "sent"]);
export const deliveryStatus = pgEnum("delivery_status", ["sent", "failed"]);
export const domainStatus = pgEnum("domain_status", ["pending", "verified"]);

export const workspaces = pgTable("workspaces", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: memberRole().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.userId] })],
);

export const domains = pgTable("domains", {
  id: uuid().primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  // A domain can only be claimed by one workspace.
  name: text().notNull().unique(),
  status: domainStatus().notNull().default("pending"),
  providerDomainId: text("provider_domain_id").notNull(),
  providerDkimId: text("provider_dkim_id").notNull(),
  dkimRecordName: text("dkim_record_name").notNull(),
  dkimRecordValue: text("dkim_record_value").notNull(),
  dkimVerified: boolean("dkim_verified").notNull().default(false),
  spfVerified: boolean("spf_verified").notNull().default(false),
  dmarcFound: boolean("dmarc_found").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
});

export const senders = pgTable("senders", {
  id: uuid().primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  domainId: uuid("domain_id")
    .notNull()
    .references(() => domains.id, { onDelete: "cascade" }),
  email: text().notNull().unique(),
  name: text().notNull(),
  providerSenderId: text("provider_sender_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const contacts = pgTable(
  "contacts",
  {
    id: uuid().primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    email: text().notNull(),
    firstName: text("first_name"),
    lastName: text("last_name"),
    status: contactStatus().notNull().default("subscribed"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
  },
  (t) => [unique("contacts_workspace_email_unique").on(t.workspaceId, t.email)],
);

export const campaigns = pgTable("campaigns", {
  id: uuid().primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  senderId: uuid("sender_id")
    .notNull()
    .references(() => senders.id, { onDelete: "restrict" }),
  name: text().notNull(),
  subject: text().notNull(),
  html: text().notNull(),
  text: text().notNull(),
  status: campaignStatus().notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  sentAt: timestamp("sent_at", { withTimezone: true }),
});

export const deliveries = pgTable(
  "deliveries",
  {
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    contactId: uuid("contact_id")
      .notNull()
      .references(() => contacts.id, { onDelete: "cascade" }),
    status: deliveryStatus().notNull(),
    messageId: text("message_id"),
    error: text(),
    at: timestamp({ withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.campaignId, t.contactId] })],
);
