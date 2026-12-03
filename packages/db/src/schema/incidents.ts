import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  jsonb,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { organizations } from "./identity";
import { monitors } from "./monitoring";

export const incidents = pgTable(
  "incidents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    monitorId: uuid("monitor_id")
      .notNull()
      .references(() => monitors.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    severity: varchar("severity", { length: 24 }).default("major").notNull(), // minor | major | critical
    status: varchar("status", { length: 24 }).default("open").notNull(), // open | acknowledged | resolved
    startedAt: timestamp("started_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("incidents_org_status_idx").on(
      table.organizationId,
      table.status,
      table.startedAt
    ),
    uniqueIndex("incidents_open_monitor_idx")
      .on(table.monitorId)
      .where(sql`${table.status} != 'resolved'`),
  ]
);

export const incidentEvents = pgTable(
  "incident_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    incidentId: uuid("incident_id")
      .notNull()
      .references(() => incidents.id, { onDelete: "cascade" }),
    eventType: varchar("event_type", { length: 32 }).notNull(), // detected | notified | acknowledged | resolved
    message: text("message").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("incident_events_incident_idx").on(table.incidentId)]
);

export interface NotificationChannelConfig {
  emails?: string[];
  url?: string;
}

export const notificationChannels = pgTable(
  "notification_channels",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    channelType: varchar("channel_type", { length: 24 }).notNull(), // email | webhook
    name: varchar("name", { length: 120 }).notNull(),
    configuration: jsonb("configuration")
      .$type<NotificationChannelConfig>()
      .default({})
      .notNull(),
    encryptedSecret: text("encrypted_secret"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("notification_channels_org_idx").on(table.organizationId)]
);

export const notificationOutbox = pgTable(
  "notification_outbox",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    incidentId: uuid("incident_id")
      .notNull()
      .references(() => incidents.id, { onDelete: "cascade" }),
    channelId: uuid("channel_id")
      .notNull()
      .references(() => notificationChannels.id, { onDelete: "cascade" }),
    eventType: varchar("event_type", { length: 32 }).notNull(), // incident_opened | incident_resolved
    idempotencyKey: varchar("idempotency_key", { length: 160 }).notNull(),
    payload: jsonb("payload")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    status: varchar("status", { length: 24 }).default("pending").notNull(), // pending | sent | failed
    attempts: integer("attempts").default(0).notNull(),
    maxAttempts: integer("max_attempts").default(5).notNull(),
    nextRetryAt: timestamp("next_retry_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("notification_outbox_idempotency_idx").on(table.idempotencyKey),
    index("notification_outbox_pending_idx")
      .on(table.status, table.nextRetryAt)
      .where(sql`${table.status} = 'pending'`),
  ]
);

export const notificationLogs = pgTable(
  "notification_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    outboxId: uuid("outbox_id")
      .notNull()
      .references(() => notificationOutbox.id, { onDelete: "cascade" }),
    provider: varchar("provider", { length: 32 }).notNull(), // resend | webhook
    providerMessageId: varchar("provider_message_id", { length: 120 }),
    status: varchar("status", { length: 24 }).notNull(), // success | failure
    responseSummary: text("response_summary"),
    attemptedAt: timestamp("attempted_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("notification_logs_outbox_idx").on(table.outboxId)]
);
