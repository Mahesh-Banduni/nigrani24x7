import { describe, it, expect, vi, afterEach } from "vitest";
import type { PoolDatabase } from "@nigrani24x7/db";
import { executeHttpCheck } from "./executor.js";
import type { MonitorRow } from "./incidents.js";

function makeMonitor(overrides: Partial<MonitorRow> = {}): MonitorRow {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    organizationId: "22222222-2222-2222-2222-222222222222",
    projectId: "33333333-3333-3333-3333-333333333333",
    name: "Example Website",
    type: "website",
    target: "https://example.com/health",
    method: "GET",
    intervalSeconds: 300,
    timeoutSeconds: 5,
    gracePeriodSeconds: null,
    expectedStatus: [200],
    configuration: {},
    status: "active",
    healthStatus: "unknown",
    consecutiveFailures: 0,
    lastCheckedAt: null,
    nextCheckAt: new Date(),
    claimedUntil: null,
    lastHeartbeatAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

const dummyDb = {} as PoolDatabase;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("executeHttpCheck", () => {
  it("records success when status matches expectedStatus", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("ok", { status: 200 })
    );

    const outcome = await executeHttpCheck(dummyDb, makeMonitor());
    expect(outcome.status).toBe("success");
    expect(outcome.responseCode).toBe(200);
    expect(outcome.responseSize).toBe(2);
    expect(outcome.errorMessage).toBeNull();
  });

  it("records failure when status does not match expectedStatus", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("bad gateway", { status: 502 })
    );

    const outcome = await executeHttpCheck(dummyDb, makeMonitor());
    expect(outcome.status).toBe("failure");
    expect(outcome.responseCode).toBe(502);
    expect(outcome.errorMessage).toContain("502");
  });

  it("blocks redirects to private/metadata IPs (SSRF protection)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, {
        status: 302,
        headers: { location: "http://169.254.169.254/latest/meta-data" },
      })
    );

    const outcome = await executeHttpCheck(dummyDb, makeMonitor());
    expect(outcome.status).toBe("failure");
    expect(outcome.errorMessage).toContain("Blocked redirect target");
  });
});
