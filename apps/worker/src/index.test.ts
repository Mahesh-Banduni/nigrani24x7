import { describe, it, expect } from "vitest";
import { app } from "./index.js";

const mockEnv = {
  DATABASE_URL: "",
  ENCRYPTION_KEY: "",
  SESSION_SECRET: "test-secret",
  SMTP_HOST: "",
  SMTP_PORT: "587",
  SMTP_SECURE: "false",
  SMTP_USER: "",
  SMTP_PASS: "",
  EMAIL_FROM: "alerts@nigrani24x7.com",
  APP_BASE_URL: "http://localhost:3000",
};

describe("Hono API routes", () => {
  it("returns service info on GET /api/v1", async () => {
    const res = await app.request("/api/v1", {}, mockEnv);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { service: string; version: string };
    expect(body.service).toBe("nigrani24x7-api");
  });

  it("returns all 4 pricing plans on GET /api/v1/plans", async () => {
    const res = await app.request("/api/v1/plans", {}, mockEnv);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { plans: Array<{ code: string }> };
    expect(body.plans.map((p) => p.code)).toEqual([
      "free",
      "starter",
      "pro",
      "business",
    ]);
  });

  it("rejects unauthenticated access to protected org routes", async () => {
    const res = await app.request(
      "/api/v1/orgs/00000000-0000-0000-0000-000000000000/monitors",
      {},
      mockEnv
    );
    expect(res.status).toBe(401);
  });

  it("returns 400 on invalid register payload", async () => {
    const res = await app.request(
      "/api/v1/auth/register",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "not-an-email", password: "123" }),
      },
      mockEnv
    );
    expect(res.status).toBe(400);
  });

  it("rejects unauthenticated access to admin routes", async () => {
    const overviewRes = await app.request("/api/v1/admin/overview", {}, mockEnv);
    expect(overviewRes.status).toBe(401);

    const usersRes = await app.request("/api/v1/admin/users", {}, mockEnv);
    expect(usersRes.status).toBe(401);

    const orgsRes = await app.request("/api/v1/admin/organizations", {}, mockEnv);
    expect(orgsRes.status).toBe(401);
  });

  it("supports comma-separated APP_BASE_URL origins for CORS", async () => {
    const multiOriginEnv = {
      ...mockEnv,
      APP_BASE_URL:
        "https://nigrani24x7-web.example.workers.dev, http://localhost:3000",
    };

    const res = await app.request(
      "/api/v1",
      {
        headers: { Origin: "http://localhost:3000" },
      },
      multiOriginEnv
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe(
      "http://localhost:3000"
    );
    expect(res.headers.get("Access-Control-Allow-Credentials")).toBe("true");
  });
});
