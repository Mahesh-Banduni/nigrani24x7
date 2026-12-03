import { eq } from "drizzle-orm";
import { PLANS } from "@nigrani24x7/shared";
import {
  createHttpDb,
  plans,
  users,
  organizations,
  organizationMembers,
  projects,
  subscriptions,
  notificationChannels,
  monitors,
  monitorChecks,
  cronHeartbeats,
  incidents,
  incidentEvents,
} from "./index.js";

async function hashPasswordPbkdf2(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 100_000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );

  const toB64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");
  return `pbkdf2$100000$${toB64(salt)}$${toB64(new Uint8Array(derived))}`;
}

async function seed() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is required");
  }

  const db = createHttpDb(databaseUrl);

  // 1. Seed subscription plans
  for (const plan of Object.values(PLANS)) {
    await db
      .insert(plans)
      .values({
        code: plan.code,
        name: plan.name,
        priceInrPaise: plan.priceInrPaise,
        maxMonitors: plan.maxMonitors,
        minIntervalSeconds: plan.minIntervalSeconds,
        historyDays: plan.historyDays,
        maxMembers: plan.maxMembers,
        features: plan.features,
      })
      .onConflictDoUpdate({
        target: plans.code,
        set: {
          name: plan.name,
          priceInrPaise: plan.priceInrPaise,
          maxMonitors: plan.maxMonitors,
          minIntervalSeconds: plan.minIntervalSeconds,
          historyDays: plan.historyDays,
          maxMembers: plan.maxMembers,
          features: plan.features,
        },
      });
  }
  console.log("Seeded Nigrani24x7 subscription plans.");

  // 2. Seed Admin user (idempotent)
  const adminEmail = "admin@nigrani24x7.com";
  let [adminUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, adminEmail))
    .limit(1);

  if (!adminUser) {
    const passwordHash = await hashPasswordPbkdf2("Admin@123456");
    const [created] = await db
      .insert(users)
      .values({
        name: "Admin User",
        email: adminEmail,
        passwordHash,
        systemRole: "super_admin",
        emailVerifiedAt: new Date(),
      })
      .returning();
    adminUser = created!;
    console.log(`Created admin user: ${adminEmail} (password: Admin@123456)`);
  } else {
    if (adminUser.systemRole !== "super_admin") {
      await db
        .update(users)
        .set({ systemRole: "super_admin", updatedAt: new Date() })
        .where(eq(users.id, adminUser.id));
    }
    console.log(`Admin user already exists: ${adminEmail}`);
  }

  // 3. Seed Organization, Membership, Project, Subscription & Channel
  const orgSlug = "nigrani24x7-demo";
  let [org] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.slug, orgSlug))
    .limit(1);

  if (!org) {
    const [createdOrg] = await db
      .insert(organizations)
      .values({
        name: "Nigrani24x7 Demo Org",
        slug: orgSlug,
        ownerId: adminUser.id,
        timezone: "Asia/Kolkata",
      })
      .returning();
    org = createdOrg!;

    await db
      .insert(organizationMembers)
      .values({
        organizationId: org.id,
        userId: adminUser.id,
        role: "owner",
      })
      .onConflictDoNothing();

    const [proPlan] = await db
      .select()
      .from(plans)
      .where(eq(plans.code, "pro"))
      .limit(1);

    if (proPlan) {
      await db
        .insert(subscriptions)
        .values({
          organizationId: org.id,
          planId: proPlan.id,
          provider: "internal",
          status: "active",
          billingCycle: "monthly",
        })
        .onConflictDoNothing();
    }

    await db.insert(notificationChannels).values({
      organizationId: org.id,
      channelType: "email",
      name: "Admin Email Alerts",
      configuration: { emails: [adminEmail] },
      isActive: true,
    });

    console.log(`Created organization: ${org.name}`);
  }

  let [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.organizationId, org.id))
    .limit(1);

  if (!project) {
    const [createdProj] = await db
      .insert(projects)
      .values({
        organizationId: org.id,
        name: "Production",
        slug: "production",
        environment: "production",
      })
      .returning();
    project = createdProj!;
  }

  // 4. Seed Sample Monitors & Historical Data (only if org has no monitors yet)
  const existingMonitors = await db
    .select({ id: monitors.id })
    .from(monitors)
    .where(eq(monitors.organizationId, org.id))
    .limit(1);

  if (existingMonitors.length === 0) {
    const now = Date.now();

    const [webMon] = await db
      .insert(monitors)
      .values({
        organizationId: org.id,
        projectId: project.id,
        name: "Main Website",
        type: "website",
        target: "https://example.com",
        method: "GET",
        intervalSeconds: 300,
        timeoutSeconds: 10,
        expectedStatus: [200],
        status: "active",
        healthStatus: "healthy",
        lastCheckedAt: new Date(now - 60_000),
        nextCheckAt: new Date(now + 240_000),
      })
      .returning();

    const [apiMon] = await db
      .insert(monitors)
      .values({
        organizationId: org.id,
        projectId: project.id,
        name: "Payments Health API",
        type: "api",
        target: "https://httpbin.org/status/200",
        method: "GET",
        intervalSeconds: 300,
        timeoutSeconds: 10,
        expectedStatus: [200],
        status: "active",
        healthStatus: "healthy",
        lastCheckedAt: new Date(now - 60_000),
        nextCheckAt: new Date(now + 240_000),
      })
      .returning();

    const [cronMon] = await db
      .insert(monitors)
      .values({
        organizationId: org.id,
        projectId: project.id,
        name: "Nightly DB Backup",
        type: "cron",
        target: "demo-cron-heartbeat-token-nigrani24x7-0001",
        method: "GET",
        intervalSeconds: 3600,
        timeoutSeconds: 10,
        gracePeriodSeconds: 300,
        expectedStatus: [200],
        status: "active",
        healthStatus: "healthy",
        lastHeartbeatAt: new Date(now - 1800_000),
        nextCheckAt: new Date(now + 2100_000),
      })
      .returning();

    // 12 hours of sample check data for charts
    if (webMon && apiMon) {
      const checkRows: Array<typeof monitorChecks.$inferInsert> = [];
      for (let h = 11; h >= 0; h--) {
        const checkedAt = new Date(now - h * 60 * 60 * 1000);
        const isTransientDip = h === 5;
        checkRows.push({
          monitorId: webMon.id,
          status: isTransientDip ? "failure" : "success",
          responseCode: isTransientDip ? 503 : 200,
          responseTimeMs: 110 + ((h * 17) % 65),
          errorMessage: isTransientDip ? "Expected status [200], got 503" : null,
          responseSize: 1256,
          checkedAt,
        });
        checkRows.push({
          monitorId: apiMon.id,
          status: "success",
          responseCode: 200,
          responseTimeMs: 180 + ((h * 23) % 90),
          errorMessage: null,
          responseSize: 512,
          checkedAt,
        });
      }
      await db.insert(monitorChecks).values(checkRows);

      // Sample resolved incident
      const [inc] = await db
        .insert(incidents)
        .values({
          organizationId: org.id,
          monitorId: webMon.id,
          title: "Main Website is down",
          description: 'Monitor "Main Website" failed 2 consecutive checks: HTTP 503',
          severity: "major",
          status: "resolved",
          startedAt: new Date(now - 5 * 60 * 60 * 1000),
          resolvedAt: new Date(now - 4.5 * 60 * 60 * 1000),
        })
        .returning();

      if (inc) {
        await db.insert(incidentEvents).values([
          {
            incidentId: inc.id,
            eventType: "detected",
            message: "HTTP 503 Service Unavailable detected.",
            createdAt: new Date(now - 5 * 60 * 60 * 1000),
          },
          {
            incidentId: inc.id,
            eventType: "resolved",
            message: "Monitor recovered (HTTP 200, 124ms).",
            createdAt: new Date(now - 4.5 * 60 * 60 * 1000),
          },
        ]);
      }
    }

    if (cronMon) {
      await db.insert(cronHeartbeats).values({
        monitorId: cronMon.id,
        receivedAt: new Date(now - 1800_000),
        status: "success",
        sourceIp: "127.0.0.1",
      });
    }

    console.log("Seeded sample monitors, checks, heartbeats, and incident.");
  }
}

seed().catch((err) => {
  console.error("Failed to seed database:", err);
  process.exit(1);
});
