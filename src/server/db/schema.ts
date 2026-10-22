import {
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const contactStatus = pgEnum("contact_status", ["subscribed", "unsubscribed"]);
export const campaignStatus = pgEnum("campaign_status", ["draft", "sending", "sent"]);
export const deliveryStatus = pgEnum("delivery_status", ["sent", "failed"]);

export const contacts = pgTable("contacts", {
  id: uuid().primaryKey().defaultRandom(),
  email: text().notNull().unique(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  status: contactStatus().notNull().default("subscribed"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
});

export const campaigns = pgTable("campaigns", {
  id: uuid().primaryKey().defaultRandom(),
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
