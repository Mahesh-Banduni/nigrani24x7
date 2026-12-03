import { PLANS } from "@nigrani24x7/shared";
import { createHttpDb, plans } from "./index.js";

async function seed() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is required");
  }

  const db = createHttpDb(databaseUrl);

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
}

seed().catch((err) => {
  console.error("Failed to seed database:", err);
  process.exit(1);
});
