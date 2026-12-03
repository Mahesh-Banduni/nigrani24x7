import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  jsonb,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import type { PlanDefinition } from "@nigrani24x7/shared";
import { organizations, users } from "./identity";

export const plans = pgTable(
  "plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: varchar("code", { length: 32 }).notNull(),
    name: varchar("name", { length: 64 }).notNull(),
    priceInrPaise: integer("price_inr_paise").default(0).notNull(),
    maxMonitors: integer("max_monitors").notNull(),
    minIntervalSeconds: integer("min_interval_seconds").notNull(),
    historyDays: integer("history_days").notNull(),
    maxMembers: integer("max_members").notNull(),
    features: jsonb("features")
      .$type<PlanDefinition["features"]>()
      .notNull(),
  },
  (table) => [uniqueIndex("plans_code_idx").on(table.code)]
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    planId: uuid("plan_id")
      .notNull()
      .references(() => plans.id, { onDelete: "restrict" }),
    provider: varchar("provider", { length: 32 }).default("internal").notNull(),
    providerSubscriptionId: varchar("provider_subscription_id", { length: 120 }),
    status: varchar("status", { length: 32 }).default("active").notNull(),
    billingCycle: varchar("billing_cycle", { length: 24 })
      .default("monthly")
      .notNull(),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("subscriptions_org_idx").on(table.organizationId)]
);

export const schedulerRuns = pgTable(
  "scheduler_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    startedAt: timestamp("started_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    monitorsSelected: integer("monitors_selected").default(0).notNull(),
    checksCompleted: integer("checks_completed").default(0).notNull(),
    checksFailed: integer("checks_failed").default(0).notNull(),
    checksDeferred: integer("checks_deferred").default(0).notNull(),
    outboxProcessed: integer("outbox_processed").default(0).notNull(),
    errorSummary: text("error_summary"),
  },
  (table) => [index("scheduler_runs_started_idx").on(table.startedAt)]
);

export const apiTokens = pgTable(
  "api_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 100 }).notNull(),
    tokenHash: varchar("token_hash", { length: 128 }).notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("api_tokens_hash_idx").on(table.tokenHash)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 80 }).notNull(),
    resourceType: varchar("resource_type", { length: 48 }).notNull(),
    resourceId: uuid("resource_id"),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("audit_logs_org_created_idx").on(
      table.organizationId,
      table.createdAt
    ),
  ]
);
