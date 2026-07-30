"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  useIncidents,
  useSelectedRobot,
  useTelemetry,
} from "@/hooks/useReverb";
import { commandErrorMessage, sendRobotCommand } from "@/lib/commands";
import { clampPercent, formatCoord, formatTimeAgo } from "@/lib/format";
import { useOperationsStore } from "@/store/operationsStore";
import type { Command } from "@/types/operations";

function Gauge({
  label,
  display,
  percent,
  barClass,
}: {
  label: string;
  display: string;
  percent: number;
  barClass: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-xs text-void-400">{label}</span>
        <span className="font-mono text-sm tabular-nums text-white">{display}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-void-800">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${barClass}`}
          style={{ width: `${clampPercent(percent)}%` }}
        />
      </div>
    </div>
  );
}

export function TelemetryPanel() {
  const robot = useSelectedRobot();
  const telemetry = useTelemetry(robot?.id);
  const incidents = useIncidents({ activeOnly: true });
  const setSelectedRobotId = useOperationsStore((s) => s.setSelectedRobotId);
  const applyCommandDispatched = useOperationsStore(
    (s) => s.applyCommandDispatched
  );
  const robots = useOperationsStore((s) => s.robots);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const robotIncident = incidents.find((i) => i.robot_id === robot?.id);
  const temp = telemetry?.temperature ?? null;
  const smoke = telemetry?.smoke_level ?? null;
  const battery =
    telemetry?.battery_level ?? robot?.battery_level ?? null;
  const location = telemetry?.location ?? robot?.location;
  const canCommand = Boolean(robot?.is_available);

  async function runCommand(
    key: string,
    action: () => Promise<Command>,
    success: string
  ) {
    if (!robot) return;
    setBusy(key);
    const toastId = toast.loading("Dispatching command…");
    try {
      const command = await action();
      applyCommandDispatched({ command });
      toast.success(success, { id: toastId });
    } catch (error) {
      toast.error("Command failed", {
        id: toastId,
        description: commandErrorMessage(error),
      });
    } finally {
      setBusy(null);
    }
  }

  if (!robot) {
    return (
      <div className="card flex h-full min-h-[320px] flex-col justify-center p-6">
        <h2 className="text-sm font-medium text-white">Live telemetry</h2>
        <p className="mt-2 text-sm text-void-400">
          {robots.length === 0
            ? "No robots provisioned yet."
            : "Select a robot on the map to view live telemetry."}
        </p>
      </div>
    );
  }

  return (
    <div className="card flex h-full min-h-[320px] flex-col p-5">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-white">
            {robot.serial_number} — Live telemetry
          </h2>
          <p className="mt-1 text-xs text-void-400">{robot.name}</p>
        </div>
        {robots.length > 1 && (
          <select
            value={robot.id}
            onChange={(e) => setSelectedRobotId(e.target.value)}
            className="rounded-md border border-void-700 bg-void-950 px-2 py-1 text-xs text-void-200 outline-none focus:border-flame-500"
          >
            {robots.map((r) => (
              <option key={r.id} value={r.id}>
                {r.serial_number}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="space-y-4">
        <Gauge
          label="Temperature"
          display={temp == null ? "—" : `${temp.toFixed(1)}°C`}
          percent={temp == null ? 0 : (temp / 300) * 100}
          barClass="bg-flame-500"
        />
        <Gauge
          label="Smoke level"
          display={smoke == null ? "—" : `${smoke} ppm`}
          percent={smoke == null ? 0 : (smoke / 1000) * 100}
          barClass="bg-smoke-500"
        />
        <Gauge
          label="Battery"
          display={battery == null ? "—" : `${battery}%`}
          percent={battery ?? 0}
          barClass={
            battery != null && battery < 25 ? "bg-red-500" : "bg-emerald-500"
          }
        />
      </div>

      <p className="mt-5 font-mono text-[11px] leading-relaxed text-void-500">
        Last reading GPS: {formatCoord(location?.lat)},{" "}
        {formatCoord(location?.lng)} ·{" "}
        {formatTimeAgo(telemetry?.recorded_at ?? robot.last_seen_at, now)}
      </p>

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <button
          type="button"
          disabled={!canCommand || busy !== null}
          onClick={() =>
            void runCommand(
              "suppress",
              () =>
                sendRobotCommand({
                  robotId: robot.id,
                  commandType: "suppress",
                  incidentId: robotIncident?.id,
                }),
              "Suppress command dispatched"
            )
          }
          className="rounded-lg border border-flame-600/70 px-3 py-2 text-sm font-medium text-flame-400 transition hover:bg-flame-950/50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Suppress
        </button>
        <button
          type="button"
          disabled={!canCommand || busy !== null || !robotIncident?.location}
          onClick={() => {
            if (!robotIncident?.location) {
              toast.error("No incident coordinates for Move to");
              return;
            }
            void runCommand(
              "move_to",
              () =>
                sendRobotCommand({
                  robotId: robot.id,
                  commandType: "move_to",
                  incidentId: robotIncident.id,
                  payload: {
                    lat: robotIncident.location!.lat,
                    lng: robotIncident.location!.lng,
                  },
                }),
              "Move to command dispatched"
            );
          }}
          className="btn-smoke disabled:cursor-not-allowed disabled:opacity-40"
        >
          Move to
        </button>
        <button
          type="button"
          disabled={!canCommand || busy !== null}
          onClick={() =>
            void runCommand(
              "return_home",
              () =>
                sendRobotCommand({
                  robotId: robot.id,
                  commandType: "return_home",
                }),
              "Return home command dispatched"
            )
          }
          className="btn-ghost disabled:cursor-not-allowed disabled:opacity-40"
        >
          Return
        </button>
      </div>

      {!canCommand && (
        <p className="mt-3 text-xs text-void-500">
          Robot unavailable for commands · {robot.status.label}
        </p>
      )}

      {telemetry?.fire_detected && (
        <div className="mt-3 animate-pulse-flame rounded-lg border border-red-800/60 bg-red-950/40 px-3 py-2 text-xs font-medium text-red-300">
          Fire detected on latest reading
        </div>
      )}
    </div>
  );
}
