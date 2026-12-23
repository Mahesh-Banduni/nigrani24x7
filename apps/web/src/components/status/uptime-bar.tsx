import type { ComponentStatus } from "@/lib/public-site";

const COLORS: Record<ComponentStatus, string> = {
  operational: "bg-emerald-400/85",
  degraded: "bg-amber-400",
  outage: "bg-rose-500",
};

export function UptimeBar({
  history,
  label,
}: {
  history: ComponentStatus[];
  label: string;
}) {
  return (
    <div
      className="flex gap-[3px]"
      role="img"
      aria-label={`${label}: ${history.length} day uptime history`}
    >
      {history.map((status, index) => (
        <span
          key={index}
          title={`Day ${history.length - index} ago: ${status}`}
          className={`h-7 min-w-[4px] flex-1 rounded-[2px] ${COLORS[status]}`}
        />
      ))}
    </div>
  );
}
