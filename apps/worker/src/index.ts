import { Hono } from "hono";
import { cors } from "hono/cors";
import { PLANS } from "@nigrani24x7/shared";
import type { AppEnv } from "./env.js";
import { healthRoutes } from "./routes/health.js";
import { heartbeatRoutes } from "./routes/heartbeat.js";
import { authRoutes } from "./routes/auth.js";
import { orgRoutes } from "./routes/orgs.js";
import { monitorRoutes } from "./routes/monitors.js";
import { incidentRoutes } from "./routes/incidents.js";
import { notificationRoutes } from "./routes/notifications.js";
import { dashboardRoutes } from "./routes/dashboard.js";
import { adminRoutes } from "./routes/admin.js";
import { runScheduledCycle } from "./engine/scheduler.js";

export const app = new Hono<AppEnv>();

function resolveCorsOrigin(
  requestOrigin: string | undefined,
  configuredOrigins: string | undefined
): string {
  const allowed = (configuredOrigins || "http://localhost:3000")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  if (requestOrigin && allowed.includes(requestOrigin)) {
    return requestOrigin;
  }
  return allowed[0] ?? "http://localhost:3000";
}

app.use("/api/*", async (c, next) => {
  const middleware = cors({
    origin: (requestOrigin) =>
      resolveCorsOrigin(requestOrigin, c.env?.APP_BASE_URL),
    credentials: true,
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  });
  return middleware(c, next);
});

app.route("/", healthRoutes);
app.route("/", heartbeatRoutes);

app.get("/api/v1", (c) =>
  c.json({
    service: "nigrani24x7-api",
    version: "0.1.0",
  })
);

app.get("/api/v1/plans", (c) => {
  c.header("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  return c.json({ plans: Object.values(PLANS) });
});

app.route("/api/v1/auth", authRoutes);
app.route("/api/v1/orgs", orgRoutes);
app.route("/api/v1/orgs", monitorRoutes);
app.route("/api/v1/orgs", incidentRoutes);
app.route("/api/v1/orgs", notificationRoutes);
app.route("/api/v1/orgs", dashboardRoutes);
app.route("/api/v1/admin", adminRoutes);

app.notFound((c) => c.json({ error: "Not found" }, 404));

app.onError((err, c) => {
  console.error("Unhandled Worker error:", err);
  return c.json({ error: "Internal server error" }, 500);
});

export default {
  fetch: app.fetch,
  async scheduled(
    _controller: ScheduledController,
    env: AppEnv["Bindings"],
    ctx: ExecutionContext
  ): Promise<void> {
    ctx.waitUntil(runScheduledCycle(env));
  },
};
