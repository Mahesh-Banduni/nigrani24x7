import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  bigint,
  jsonb,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { organizations, projects } from "./identity";

export interface MonitorConfiguration {
  headers?: Record<string, string>;
  body?: string | null;
}

export const monitors = pgTable(
  "monitors",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    type: varchar("type", { length: 24 }).notNull(), // website | api | cron
    target: text("target").notNull(), // URL or high-entropy cron token
    method: varchar("method", { length: 16 }).default("GET").notNull(),
    intervalSeconds: integer("interval_seconds").default(300).notNull(),
    timeoutSeconds: integer("timeout_seconds").default(10).notNull(),
    gracePeriodSeconds: integer("grace_period_seconds"),
    expectedStatus: jsonb("expected_status")
      .$type<number[]>()
      .default([200])
      .notNull(),
    configuration: jsonb("configuration")
      .$type<MonitorConfiguration>()
      .default({})
      .notNull(),
    status: varchar("status", { length: 24 }).default("active").notNull(), // active | paused
    healthStatus: varchar("health_status", { length: 24 })
      .default("unknown")
      .notNull(), // healthy | degraded | down | unknown
    consecutiveFailures: integer("consecutive_failures").default(0).notNull(),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
    nextCheckAt: timestamp("next_check_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    claimedUntil: timestamp("claimed_until", { withTimezone: true }),
    lastHeartbeatAt: timestamp("last_heartbeat_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("monitors_due_idx")
      .on(table.status, table.nextCheckAt)
      .where(sql`${table.status} = 'active'`),
    index("monitors_org_idx").on(table.organizationId),
    index("monitors_org_health_idx").on(
      table.organizationId,
      table.healthStatus
    ),
    index("monitors_org_created_idx").on(table.organizationId, table.createdAt),
    index("monitors_project_idx").on(table.projectId),
    uniqueIndex("monitors_cron_target_idx")
      .on(table.target)
      .where(sql`${table.type} = 'cron'`),
  ]
);

export const monitorSecrets = pgTable(
  "monitor_secrets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    monitorId: uuid("monitor_id")
      .notNull()
      .references(() => monitors.id, { onDelete: "cascade" }),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    encryptedPayload: text("encrypted_payload").notNull(),
    iv: text("iv").notNull(),
    keyVersion: integer("key_version").default(1).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("monitor_secrets_monitor_idx").on(table.monitorId)]
);

export const monitorChecks = pgTable(
  "monitor_checks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    monitorId: uuid("monitor_id")
      .notNull()
      .references(() => monitors.id, { onDelete: "cascade" }),
    status: varchar("status", { length: 16 }).notNull(), // success | failure
    responseCode: integer("response_code"),
    responseTimeMs: integer("response_time_ms"),
    errorMessage: text("error_message"),
    responseSize: bigint("response_size", { mode: "number" }),
    checkedAt: timestamp("checked_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    location: varchar("location", { length: 32 }).default("cf-edge").notNull(),
  },
  (table) => [
    index("monitor_checks_monitor_checked_idx").on(
      table.monitorId,
      table.checkedAt
    ),
    index("monitor_checks_checked_at_idx").on(table.checkedAt),
  ]
);

export const cronHeartbeats = pgTable(
  "cron_heartbeats",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    monitorId: uuid("monitor_id")
      .notNull()
      .references(() => monitors.id, { onDelete: "cascade" }),
    receivedAt: timestamp("received_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    executionId: uuid("execution_id"),
    status: varchar("status", { length: 16 }).default("success").notNull(),
    durationMs: integer("duration_ms"),
    sourceIp: varchar("source_ip", { length: 64 }),
  },
  (table) => [
    index("cron_heartbeats_monitor_received_idx").on(
      table.monitorId,
      table.receivedAt
    ),
  ]
);
