"use client";

import { useState } from "react";
import { toast } from "sonner";
import { commandErrorMessage, sendRobotCommand, type CommandType } from "@/lib/commands";
import { useCanSendCommands } from "@/hooks/usePermissions";
import { useOperationsStore } from "@/store/operationsStore";
import type { Incident, Robot } from "@/types/operations";

type RobotCommandPanelProps = {
  robot: Robot;
  incident?: Incident | null;
};

export function RobotCommandPanel({ robot, incident }: RobotCommandPanelProps) {
  const canSend = useCanSendCommands();
  const applyCommandDispatched = useOperationsStore(
    (s) => s.applyCommandDispatched
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [lat, setLat] = useState(
    incident?.location?.lat?.toString() ?? robot.location?.lat?.toString() ?? ""
  );
  const [lng, setLng] = useState(
    incident?.location?.lng?.toString() ?? robot.location?.lng?.toString() ?? ""
  );

  const disabled = !canSend || !robot.is_available || busy !== null;

  async function dispatch(
    key: string,
    commandType: CommandType,
    payload: Record<string, unknown> | null = null
  ) {
    setBusy(key);
    const toastId = toast.loading(`Sending ${commandType.replaceAll("_", " ")}…`);
    try {
      const command = await sendRobotCommand({
        robotId: robot.id,
        commandType,
        payload,
        incidentId: incident?.id,
      });
      applyCommandDispatched({ command });
      toast.success("Command dispatched", { id: toastId });
    } catch (error) {
      toast.error("Command failed", {
        id: toastId,
        description: commandErrorMessage(error),
      });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-white">Commands</h2>
          <p className="mt-1 text-xs text-void-400">
            {robot.is_available
              ? "Dispatch controls to this unit"
              : `Unavailable · ${robot.status.label}`}
          </p>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <button
          type="button"
          disabled={disabled}
          onClick={() => void dispatch("suppress", "suppress")}
          className="rounded-lg border border-flame-600/70 px-3 py-2 text-sm font-medium text-flame-400 transition hover:bg-flame-950/40 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Suppress
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => void dispatch("return_home", "return_home")}
          className="btn-ghost disabled:cursor-not-allowed disabled:opacity-40"
        >
          Return home
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => void dispatch("siren", "activate_siren")}
          className="btn-ghost disabled:cursor-not-allowed disabled:opacity-40"
        >
          Siren
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => void dispatch("stop", "stop")}
          className="rounded-lg border border-red-800/70 px-3 py-2 text-sm font-medium text-red-400 transition hover:bg-red-950/40 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Stop
        </button>
      </div>

      <div className="rounded-lg border border-void-800 bg-void-950/60 p-3">
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-void-400">
          Move to
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="number"
            step="any"
            placeholder="Latitude"
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-smoke-500"
          />
          <input
            type="number"
            step="any"
            placeholder="Longitude"
            value={lng}
            onChange={(e) => setLng(e.target.value)}
            className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-smoke-500"
          />
          <button
            type="button"
            disabled={disabled || !lat || !lng}
            onClick={() =>
              void dispatch("move_to", "move_to", {
                lat: Number(lat),
                lng: Number(lng),
              })
            }
            className="btn-smoke shrink-0 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Move to
          </button>
        </div>
      </div>

      {!canSend && (
        <p className="mt-3 text-xs text-void-500">
          Your role cannot send robot commands.
        </p>
      )}
    </div>
  );
}
