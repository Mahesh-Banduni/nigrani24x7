export type AnalyticsRange = "1h" | "6h" | "24h" | "7d";

export interface RawAnalyticsCheck {
  monitorId?: string;
  status: string;
  responseCode?: number | null;
  responseTimeMs: number | null;
  errorMessage?: string | null;
  checkedAt: Date | string;
}

export interface AnalyticsBucketPoint {
  time: string;
  label: string;
  uptimePct: number;
  avgLatencyMs: number;
  minLatencyMs: number;
  maxLatencyMs: number;
  p95LatencyMs: number;
  checks: number;
  successCount: number;
  failCount: number;
}

export interface PercentileStats {
  p50: number;
  p95: number;
  p99: number;
  min: number;
  max: number;
}

export interface StatusCodeBucket {
  category: string;
  label: string;
  count: number;
}

export interface LatencyHistogramBucket {
  range: string;
  count: number;
}

export function resolveAnalyticsRange(input?: string): {
  range: AnalyticsRange;
  since: Date;
  bucketMs: number;
} {
  const now = Date.now();
  if (input === "1h") {
    return {
      range: "1h",
      since: new Date(now - 60 * 60 * 1000),
      bucketMs: 5 * 60 * 1000,
    };
  }
  if (input === "6h") {
    return {
      range: "6h",
      since: new Date(now - 6 * 60 * 60 * 1000),
      bucketMs: 30 * 60 * 1000,
    };
  }
  if (input === "7d") {
    return {
      range: "7d",
      since: new Date(now - 7 * 24 * 60 * 60 * 1000),
      bucketMs: 24 * 60 * 60 * 1000,
    };
  }
  return {
    range: "24h",
    since: new Date(now - 24 * 60 * 60 * 1000),
    bucketMs: 60 * 60 * 1000,
  };
}

function calcPercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)
  );
  return Math.round(sorted[idx] ?? 0);
}

export function computePercentiles(latencies: number[]): PercentileStats {
  if (latencies.length === 0) {
    return { p50: 0, p95: 0, p99: 0, min: 0, max: 0 };
  }
  const sorted = [...latencies].sort((a, b) => a - b);
  return {
    p50: calcPercentile(sorted, 50),
    p95: calcPercentile(sorted, 95),
    p99: calcPercentile(sorted, 99),
    min: Math.round(sorted[0] ?? 0),
    max: Math.round(sorted[sorted.length - 1] ?? 0),
  };
}

export function computeLatencyHistogram(
  latencies: number[]
): LatencyHistogramBucket[] {
  const counts = {
    fast: 0,
    good: 0,
    moderate: 0,
    slow: 0,
    verySlow: 0,
  };
  for (const ms of latencies) {
    if (ms < 100) counts.fast++;
    else if (ms < 250) counts.good++;
    else if (ms < 500) counts.moderate++;
    else if (ms < 1000) counts.slow++;
    else counts.verySlow++;
  }
  return [
    { range: "<100ms", count: counts.fast },
    { range: "100-250ms", count: counts.good },
    { range: "250-500ms", count: counts.moderate },
    { range: "500ms-1s", count: counts.slow },
    { range: ">1s", count: counts.verySlow },
  ];
}

export function computeStatusCodeBreakdown(
  checks: RawAnalyticsCheck[]
): StatusCodeBucket[] {
  const buckets = new Map<string, number>();
  for (const chk of checks) {
    let key: string;
    const code = chk.responseCode;
    if (code != null && code >= 200 && code < 300) key = "2xx";
    else if (code != null && code >= 300 && code < 400) key = "3xx";
    else if (code != null && code >= 400 && code < 500) key = "4xx";
    else if (code != null && code >= 500 && code < 600) key = "5xx";
    else if (chk.status === "success") key = "2xx";
    else key = "err";
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  const order: Array<{ category: string; label: string }> = [
    { category: "2xx", label: "2xx OK" },
    { category: "3xx", label: "3xx Redirect" },
    { category: "4xx", label: "4xx Client" },
    { category: "5xx", label: "5xx Server" },
    { category: "err", label: "Timeout / Err" },
  ];

  return order
    .map((o) => ({
      category: o.category,
      label: o.label,
      count: buckets.get(o.category) ?? 0,
    }))
    .filter((b) => b.count > 0);
}

export function buildTimeSeries(
  checks: RawAnalyticsCheck[],
  range: AnalyticsRange,
  bucketMs: number
): AnalyticsBucketPoint[] {
  const buckets = new Map<
    string,
    {
      total: number;
      success: number;
      fail: number;
      latencies: number[];
    }
  >();

  for (const chk of checks) {
    const ms = new Date(chk.checkedAt).getTime();
    const bucketStart = Math.floor(ms / bucketMs) * bucketMs;
    const key = new Date(bucketStart).toISOString();
    const b = buckets.get(key) ?? {
      total: 0,
      success: 0,
      fail: 0,
      latencies: [],
    };
    b.total++;
    if (chk.status === "success") b.success++;
    else b.fail++;
    if (chk.responseTimeMs != null && Number.isFinite(chk.responseTimeMs)) {
      b.latencies.push(chk.responseTimeMs);
    }
    buckets.set(key, b);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([time, b]) => {
      const sorted = [...b.latencies].sort((x, y) => x - y);
      const sum = sorted.reduce((acc, v) => acc + v, 0);
      const d = new Date(time);
      const label =
        range === "7d"
          ? d.toLocaleDateString([], { month: "short", day: "numeric" })
          : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      return {
        time,
        label,
        uptimePct:
          b.total > 0 ? Number(((b.success / b.total) * 100).toFixed(2)) : 100,
        avgLatencyMs:
          sorted.length > 0 ? Math.round(sum / sorted.length) : 0,
        minLatencyMs: sorted.length > 0 ? Math.round(sorted[0] ?? 0) : 0,
        maxLatencyMs:
          sorted.length > 0 ? Math.round(sorted[sorted.length - 1] ?? 0) : 0,
        p95LatencyMs: calcPercentile(sorted, 95),
        checks: b.total,
        successCount: b.success,
        failCount: b.fail,
      };
    });
}
