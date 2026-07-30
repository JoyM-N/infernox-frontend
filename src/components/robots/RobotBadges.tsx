import type { Robot } from "@/types/operations";

const STATUS_CLASS: Record<string, string> = {
  online: "badge-online",
  idle: "badge-online",
  active: "badge-active",
  offline: "badge-offline",
  error: "badge-error",
  maintenance: "badge-offline",
};

export function RobotStatusBadge({ robot }: { robot: Robot }) {
  const className =
    STATUS_CLASS[robot.status.value] ??
    (robot.is_online ? "badge-online" : "badge-offline");

  return (
    <span className={className}>
      {robot.is_online ? "Online" : robot.status.label}
    </span>
  );
}

export function BatteryBadge({ level }: { level: number | null }) {
  if (level == null) {
    return <span className="text-xs text-void-500">—</span>;
  }

  const color =
    level < 20
      ? "text-red-400"
      : level < 40
        ? "text-amber-400"
        : "text-emerald-400";

  return (
    <span className={`font-mono text-xs tabular-nums ${color}`}>{level}%</span>
  );
}
