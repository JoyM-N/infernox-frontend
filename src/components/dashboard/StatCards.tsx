"use client";

import { useMemo } from "react";
import {
  useCommands,
  useIncidents,
  useRobots,
  useTelemetry,
} from "@/hooks/useReverb";
import { useOperationsStore } from "@/store/operationsStore";

export function StatCards() {
  const robots = useRobots();
  const incidents = useIncidents({ activeOnly: true });
  const commands = useCommands();
  const telemetryByRobotId = useOperationsStore((s) => s.telemetryByRobotId);
  const selectedRobotId = useOperationsStore((s) => s.selectedRobotId);
  const selectedTelemetry = useTelemetry(selectedRobotId);

  const onlineCount = robots.filter((r) => r.is_online).length;
  const criticalCount = incidents.filter(
    (i) => i.severity.value === "critical"
  ).length;

  const avgTemp = useMemo(() => {
    const temps = Object.values(telemetryByRobotId)
      .map((t) => t.temperature)
      .filter((t): t is number => t != null);
    if (temps.length === 0) {
      return selectedTelemetry?.temperature ?? null;
    }
    return temps.reduce((a, b) => a + b, 0) / temps.length;
  }, [telemetryByRobotId, selectedTelemetry]);

  const executedCount = commands.filter(
    (c) => c.status.value === "executed" || c.status.value === "acknowledged"
  ).length;
  const allExecuted =
    commands.length > 0 && executedCount === commands.length;

  const cards = [
    {
      label: "Active robots",
      value: String(onlineCount),
      valueClass: "text-flame-400",
      meta: (
        <span className="text-emerald-400">
          • {onlineCount} online
        </span>
      ),
    },
    {
      label: "Open Incidents",
      value: String(incidents.length),
      valueClass: incidents.length > 0 ? "text-red-400" : "text-void-300",
      meta:
        incidents.length === 0 ? (
          <span className="text-void-500">All clear</span>
        ) : criticalCount > 0 ? (
          <span className="text-red-400">▲ {criticalCount} Critical</span>
        ) : (
          <span className="text-amber-400">Active</span>
        ),
    },
    {
      label: "Avg temperature",
      value: avgTemp == null ? "—" : `${avgTemp.toFixed(0)}°C`,
      valueClass: "text-flame-400",
      meta:
        avgTemp == null ? (
          <span className="text-void-500">Awaiting telemetry</span>
        ) : avgTemp < 60 ? (
          <span className="text-void-400">Normal range</span>
        ) : (
          <span className="text-red-400">Elevated</span>
        ),
    },
    {
      label: "Commands sent",
      value: String(commands.length),
      valueClass: "text-smoke-400",
      meta:
        commands.length === 0 ? (
          <span className="text-void-500">No commands yet</span>
        ) : allExecuted ? (
          <span className="text-emerald-400">• All executed</span>
        ) : (
          <span className="text-smoke-400">
            • {executedCount}/{commands.length} completed
          </span>
        ),
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="card animate-fade-in p-4 sm:p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-void-400">
            {card.label}
          </p>
          <p className={`mt-2 text-3xl font-semibold tabular-nums ${card.valueClass}`}>
            {card.value}
          </p>
          <p className="mt-2 text-xs">{card.meta}</p>
        </div>
      ))}
    </div>
  );
}
