import { eq } from "drizzle-orm";
import {
  MONITOR_DEFAULTS,
  type ApiSecretsInput,
} from "@nigrani24x7/shared";
import { type PoolDatabase, monitorSecrets } from "@nigrani24x7/db";
import { decryptSecret } from "../lib/crypto.js";
import { validateTargetUrl } from "./ssrf.js";
import type { CheckOutcome, MonitorRow } from "./incidents.js";

async function readBoundedResponseSize(
  response: Response,
  maxBytes: number
): Promise<number> {
  if (!response.body) return 0;
  const reader = response.body.getReader();
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error(`Response exceeded ${maxBytes} byte limit`);
      }
    }
  } finally {
    reader.releaseLock();
  }
  return total;
}

async function loadMonitorHeaders(
  db: PoolDatabase,
  monitor: MonitorRow,
  encryptionKey?: string
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "User-Agent": "Nigrani24x7/1.0 (+https://nigrani24x7.com)",
    ...(monitor.configuration?.headers ?? {}),
  };

  if (monitor.type !== "api" || !encryptionKey) {
    return headers;
  }

  const [secretRow] = await db
    .select()
    .from(monitorSecrets)
    .where(eq(monitorSecrets.monitorId, monitor.id))
    .limit(1);

  if (!secretRow) return headers;

  const plaintext = await decryptSecret(
    secretRow.encryptedPayload,
    secretRow.iv,
    encryptionKey
  );
  const secrets = JSON.parse(plaintext) as ApiSecretsInput;

  if (secrets.authType === "bearer" && secrets.token) {
    headers["Authorization"] = `Bearer ${secrets.token}`;
  } else if (
    secrets.authType === "api_key" &&
    secrets.apiKeyHeader &&
    secrets.apiKeyValue
  ) {
    headers[secrets.apiKeyHeader] = secrets.apiKeyValue;
  }

  if (secrets.secretHeaders) {
    for (const [k, v] of Object.entries(secrets.secretHeaders)) {
      headers[k] = v;
    }
  }

  return headers;
}

/**
 * Executes a single website or API HTTP check with SSRF/redirect guards,
 * bounded timeout, and bounded response size.
 */
export async function executeHttpCheck(
  db: PoolDatabase,
  monitor: MonitorRow,
  encryptionKey?: string
): Promise<CheckOutcome> {
  const initialCheck = validateTargetUrl(monitor.target);
  if (!initialCheck.ok) {
    return {
      status: "failure",
      responseCode: null,
      responseTimeMs: null,
      errorMessage: `Blocked URL: ${initialCheck.reason}`,
      responseSize: null,
    };
  }

  const timeoutSec = Math.min(
    Math.max(monitor.timeoutSeconds, 1),
    MONITOR_DEFAULTS.MAX_TIMEOUT_SECONDS
  );

  let headers: Record<string, string>;
  try {
    headers = await loadMonitorHeaders(db, monitor, encryptionKey);
  } catch (err) {
    return {
      status: "failure",
      responseCode: null,
      responseTimeMs: null,
      errorMessage:
        err instanceof Error
          ? `Failed to decrypt monitor credentials: ${err.message}`
          : "Failed to decrypt monitor credentials",
      responseSize: null,
    };
  }

  const startedAt = Date.now();
  let currentUrl = initialCheck.url.toString();
  let currentMethod = monitor.type === "api" ? monitor.method : "GET";
  let currentBody =
    monitor.type === "api" && currentMethod !== "GET"
      ? (monitor.configuration?.body ?? undefined)
      : undefined;

  try {
    let response: Response | null = null;

    for (let hop = 0; hop <= MONITOR_DEFAULTS.MAX_REDIRECTS; hop++) {
      const res = await fetch(currentUrl, {
        method: currentMethod,
        headers,
        body: currentBody,
        redirect: "manual",
        signal: AbortSignal.timeout(timeoutSec * 1000),
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location) {
          response = res;
          break;
        }
        if (hop === MONITOR_DEFAULTS.MAX_REDIRECTS) {
          return {
            status: "failure",
            responseCode: res.status,
            responseTimeMs: Date.now() - startedAt,
            errorMessage: `Exceeded maximum redirects (${MONITOR_DEFAULTS.MAX_REDIRECTS})`,
            responseSize: null,
          };
        }

        const resolved = new URL(location, currentUrl).toString();
        const redirectCheck = validateTargetUrl(resolved);
        if (!redirectCheck.ok) {
          return {
            status: "failure",
            responseCode: res.status,
            responseTimeMs: Date.now() - startedAt,
            errorMessage: `Blocked redirect target: ${redirectCheck.reason}`,
            responseSize: null,
          };
        }

        currentUrl = redirectCheck.url.toString();
        if (res.status === 303) {
          currentMethod = "GET";
          currentBody = undefined;
        }
        continue;
      }

      response = res;
      break;
    }

    if (!response) {
      return {
        status: "failure",
        responseCode: null,
        responseTimeMs: Date.now() - startedAt,
        errorMessage: "No HTTP response received",
        responseSize: null,
      };
    }

    const responseSize = await readBoundedResponseSize(
      response,
      MONITOR_DEFAULTS.MAX_RESPONSE_BYTES
    );
    const responseTimeMs = Date.now() - startedAt;
    const expected = monitor.expectedStatus?.length
      ? monitor.expectedStatus
      : [200];
    const isExpected = expected.includes(response.status);

    return {
      status: isExpected ? "success" : "failure",
      responseCode: response.status,
      responseTimeMs,
      errorMessage: isExpected
        ? null
        : `Expected status [${expected.join(", ")}], got ${response.status}`,
      responseSize,
    };
  } catch (err) {
    const responseTimeMs = Date.now() - startedAt;
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      status: "failure",
      responseCode: null,
      responseTimeMs,
      errorMessage: isTimeout
        ? `Request timed out after ${timeoutSec}s`
        : err instanceof Error
          ? err.message
          : "Network request failed",
      responseSize: null,
    };
  }
}
