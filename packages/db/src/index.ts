import { neon, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzlePool } from "drizzle-orm/neon-serverless";
import * as schema from "./schema/index.js";

export * from "./schema/index.js";

/**
 * Creates a stateless HTTP Drizzle client for fast single-query endpoints.
 */
export function createHttpDb(databaseUrl: string) {
  const sql = neon(databaseUrl);
  return drizzleHttp({ client: sql, schema });
}

/**
 * Creates a WebSocket-backed Pool Drizzle client supporting SQL transactions
 * (e.g. FOR UPDATE SKIP LOCKED and atomic incident/outbox writes).
 * Call `pool.end()` at the end of the Worker invocation.
 */
export function createPoolDb(databaseUrl: string) {
  const pool = new Pool({ connectionString: databaseUrl });
  const db = drizzlePool({ client: pool, schema });
  return { db, pool };
}

export type HttpDatabase = ReturnType<typeof createHttpDb>;
export type PoolDatabase = ReturnType<typeof createPoolDb>["db"];
