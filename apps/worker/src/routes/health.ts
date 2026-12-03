import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { createHttpDb } from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";

export const healthRoutes = new Hono<AppEnv>();

healthRoutes.get("/health", async (c) => {
  if (!c.env.DATABASE_URL) {
    return c.json({ ok: true, db: "unconfigured" });
  }

  try {
    const db = createHttpDb(c.env.DATABASE_URL);
    await db.execute(sql`SELECT 1`);
    return c.json({ ok: true, db: "connected" });
  } catch (error) {
    return c.json(
      {
        ok: false,
        db: "error",
        message: error instanceof Error ? error.message : "Unknown DB error",
      },
      503
    );
  }
});
