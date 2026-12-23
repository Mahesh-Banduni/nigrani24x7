export type ComponentStatus = "operational" | "degraded" | "outage";

export interface PublicMonitor {
  id: string;
  name: string;
  kind: "Website" | "REST API" | "Cron job";
  status: ComponentStatus;
  uptimePercent: number;
  avgLatencyMs: number;
  history: ComponentStatus[];
}

export interface PublicIncident {
  id: string;
  title: string;
  status: "resolved" | "monitoring" | "investigating";
  severity: "minor" | "major";
  startedAt: string;
  duration: string;
  updates: { time: string; text: string }[];
}

export interface PublicSite {
  domain: string;
  organization: string;
  tagline: string;
  status: ComponentStatus;
  checkedLabel: string;
  overallUptime: string;
  avgLatencyMs: number;
  daysTracked: number;
  monitors: PublicMonitor[];
  incidents: PublicIncident[];
  isDemo: boolean;
}

function hash(value: string): number {
  let acc = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    acc ^= value.charCodeAt(i);
    acc = Math.imul(acc, 16777619);
  }
  return acc >>> 0;
}

function organizationName(domain: string): string {
  const clean = domain
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/^status\./, "")
    .split(".")[0] ?? "Your team";
  const words = clean.split(/[-_]+/).filter(Boolean);
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function buildHistory(seed: number, outages: number[]): ComponentStatus[] {
  return Array.from({ length: 60 }, (_, index) => {
    if (outages.includes(index)) return "degraded";
    return ((seed + index * 17) % 97 === 0) ? "degraded" : "operational";
  });
}

/**
 * Returns the data rendered on a public `/sites/[domain]` status page.
 *
 * Until a public status-page data source is wired up to the Worker API, this
 * adapter returns deterministic sample data keyed by domain. Replacing this
 * function with a live fetch is the single integration point for real status.
 */
export function getPublicSite(domain: string): PublicSite {
  const seed = hash(domain);
  const organization = organizationName(domain);

  const monitorTemplates: Array<{
    name: string;
    kind: PublicMonitor["kind"];
    baseLatency: number;
    degradedIndex?: number;
  }> = [
    { name: "Main website", kind: "Website", baseLatency: 128 },
    { name: "App dashboard", kind: "Website", baseLatency: 184, degradedIndex: 41 },
    { name: "Public REST API", kind: "REST API", baseLatency: 96 },
    { name: "Auth & sessions API", kind: "REST API", baseLatency: 112 },
    { name: "Nightly billing job", kind: "Cron job", baseLatency: 0, degradedIndex: 23 },
  ];

  const monitors: PublicMonitor[] = monitorTemplates.map((template, index) => {
    const history = buildHistory(seed + index * 31, []);
    if (template.degradedIndex !== undefined) {
      history[template.degradedIndex] = "degraded";
      history[template.degradedIndex + 1] = "degraded";
    }
    const degraded = history.filter((entry) => entry !== "operational").length;
    return {
      id: `${index + 1}`,
      name: template.name,
      kind: template.kind,
      status: "operational",
      uptimePercent: Number((100 - degraded * 0.08).toFixed(2)),
      avgLatencyMs: template.baseLatency + (seed % 23),
      history,
    };
  });

  const incidents: PublicIncident[] = [
    {
      id: "inc-1",
      title: "Elevated latency on app dashboard",
      status: "resolved",
      severity: "minor",
      startedAt: "12 Dec 2026 · 14:22 UTC",
      duration: "11 minutes",
      updates: [
        {
          time: "14:33 UTC",
          text: "Resolved. Response times returned to baseline and all checks are passing.",
        },
        {
          time: "14:26 UTC",
          text: "Identified a slow database query after a cache refresh. A fix has been deployed.",
        },
        {
          time: "14:22 UTC",
          text: "Investigating increased response times on the app dashboard.",
        },
      ],
    },
    {
      id: "inc-2",
      title: "Delayed nightly billing job",
      status: "resolved",
      severity: "minor",
      startedAt: "04 Dec 2026 · 02:15 UTC",
      duration: "18 minutes",
      updates: [
        {
          time: "02:33 UTC",
          text: "Resolved. The scheduled job completed successfully and heartbeat checks are green.",
        },
        {
          time: "02:15 UTC",
          text: "The scheduled job missed its heartbeat window. Our team has been notified.",
        },
      ],
    },
    {
      id: "inc-3",
      title: "Brief API gateway timeouts",
      status: "resolved",
      severity: "major",
      startedAt: "21 Nov 2026 · 09:41 UTC",
      duration: "6 minutes",
      updates: [
        {
          time: "09:47 UTC",
          text: "Resolved. Traffic was rerouted and error rates returned to normal.",
        },
        {
          time: "09:41 UTC",
          text: "Investigating intermittent 504 responses on the public REST API.",
        },
      ],
    },
  ];

  return {
    domain,
    organization,
    tagline: "Live service availability and incident updates",
    status: "operational",
    checkedLabel: "Checked moments ago",
    overallUptime: "99.98%",
    avgLatencyMs: Math.round(
      monitors
        .filter((monitor) => monitor.kind !== "Cron job")
        .reduce((sum, monitor) => sum + monitor.avgLatencyMs, 0) / 4
    ),
    daysTracked: 60,
    monitors,
    incidents,
    isDemo: true,
  };
}
