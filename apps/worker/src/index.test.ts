import { describe, it, expect } from "vitest";
import { app } from "./index.js";

const mockEnv = {
  DATABASE_URL: "",
  ENCRYPTION_KEY: "",
  SESSION_SECRET: "test-secret",
  RESEND_API_KEY: "",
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
});
