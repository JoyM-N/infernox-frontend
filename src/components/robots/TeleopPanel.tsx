"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  OctagonX,
} from "lucide-react";
import { toast } from "sonner";
import {
  commandErrorMessage,
  sendRobotCommand,
  type ArmAction,
  type DriveDirection,
} from "@/lib/commands";
import { useCanSendCommands } from "@/hooks/usePermissions";
import { useOperationsStore } from "@/store/operationsStore";
import type { Robot } from "@/types/operations";

type TeleopPanelProps = {
  robot: Robot;
};

export function TeleopPanel({ robot }: TeleopPanelProps) {
  const canSend = useCanSendCommands();
  const applyCommandDispatched = useOperationsStore(
    (s) => s.applyCommandDispatched
  );
  const [busy, setBusy] = useState<string | null>(null);

  const disabled = !canSend || !robot.is_available || busy !== null;

  async function send(
    key: string,
    commandType: "drive" | "arm_joint" | "emergency_stop",
    payload: Record<string, unknown> = {}
  ) {
    setBusy(key);
    try {
      const command = await sendRobotCommand({
        robotId: robot.id,
        commandType,
        payload,
      });
      applyCommandDispatched({ command });
    } catch (error) {
      toast.error("Teleop failed", {
        description: commandErrorMessage(error),
      });
    } finally {
      setBusy(null);
    }
  }

  function drive(direction: DriveDirection) {
    void send(`drive-${direction}`, "drive", { direction });
  }

  function arm(joint: 1 | 2, action: ArmAction) {
    void send(`arm-${joint}-${action}`, "arm_joint", { joint, action });
  }

  return (
    <div className="card p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-white">Manual control</h2>
          <p className="mt-1 text-xs text-void-400">
            Drive and arm teleop — works from any operator console
          </p>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => void send("emergency", "emergency_stop", {})}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-700 bg-red-950/40 px-3 py-2 text-sm font-medium text-red-300 transition hover:bg-red-950/70 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <OctagonX className="h-4 w-4" />
          Emergency
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-void-400">
            Drive
          </p>
          <div className="mx-auto grid w-40 grid-cols-3 gap-2">
            <div />
            <TeleopButton
              label="Forward"
              disabled={disabled}
              onClick={() => drive("forward")}
            >
              <ArrowUp className="h-4 w-4" />
            </TeleopButton>
            <div />
            <TeleopButton
              label="Left"
              disabled={disabled}
              onClick={() => drive("left")}
            >
              <ArrowLeft className="h-4 w-4" />
            </TeleopButton>
            <TeleopButton
              label="Stop"
              disabled={disabled}
              onClick={() => drive("stop")}
              danger
            >
              Stop
            </TeleopButton>
            <TeleopButton
              label="Right"
              disabled={disabled}
              onClick={() => drive("right")}
            >
              <ArrowRight className="h-4 w-4" />
            </TeleopButton>
            <div />
            <TeleopButton
              label="Reverse"
              disabled={disabled}
              onClick={() => drive("reverse")}
            >
              <ArrowDown className="h-4 w-4" />
            </TeleopButton>
            <div />
          </div>
        </div>

        <div className="space-y-4">
          {[1, 2].map((joint) => (
            <div key={joint}>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-void-400">
                Arm joint {joint}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => arm(joint as 1 | 2, "up")}
                  className="btn-ghost disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Up
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => arm(joint as 1 | 2, "down")}
                  className="btn-ghost disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Down
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => arm(joint as 1 | 2, "stop")}
                  className="rounded-lg border border-red-900/50 px-3 py-2 text-sm text-red-300 transition hover:bg-red-950/30 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Stop
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {!canSend && (
        <p className="mt-4 text-xs text-void-500">
          Your role cannot send teleop commands.
        </p>
      )}
      {canSend && !robot.is_available && (
        <p className="mt-4 text-xs text-void-500">
          Robot unavailable for teleop · {robot.status.label}
        </p>
      )}
    </div>
  );
}

function TeleopButton({
  children,
  label,
  onClick,
  disabled,
  danger = false,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-11 items-center justify-center rounded-lg border text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
        danger
          ? "border-red-800/70 text-red-300 hover:bg-red-950/40"
          : "border-void-700 text-void-200 hover:border-flame-600/50 hover:bg-flame-950/30 hover:text-flame-300"
      }`}
    >
      {children}
    </button>
  );
}
