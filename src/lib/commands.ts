import { isAxiosError } from "axios";
import api from "@/lib/api";
import type { Command } from "@/types/operations";

export type CommandType =
  | "move_to"
  | "suppress"
  | "return_home"
  | "activate_siren"
  | "stop"
  | "emergency_stop"
  | "drive"
  | "arm_joint";

export type DriveDirection = "forward" | "reverse" | "left" | "right" | "stop";
export type ArmAction = "up" | "down" | "stop";

/** Mission / general robot commands (Commands page) */
export const GENERAL_COMMAND_TYPES = [
  "move_to",
  "suppress",
  "return_home",
  "activate_siren",
  "stop",
] as const;

/** Drive / arm / emergency teleop (Manual control page) */
export const TELEOP_COMMAND_TYPES = [
  "drive",
  "arm_joint",
  "emergency_stop",
] as const;

type SendCommandInput = {
  robotId: string;
  commandType: CommandType;
  payload?: Record<string, unknown> | null;
  incidentId?: string | null;
};

export async function sendRobotCommand({
  robotId,
  commandType,
  payload = null,
  incidentId = null,
}: SendCommandInput): Promise<Command> {
  const body: {
    command_type: CommandType;
    payload: Record<string, unknown>;
    incident_id?: string;
  } = {
    command_type: commandType,
    payload: payload ?? {},
  };

  if (incidentId) {
    body.incident_id = incidentId;
  }

  const res = await api.post<{ message: string; command: Command }>(
    `/robots/${robotId}/commands`,
    body
  );
  return res.data.command;
}

export function commandErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      | {
          message?: string;
          errors?: Record<string, string[]>;
        }
      | undefined;

    if (error.response?.status === 423) {
      return data?.message ?? "This resource is locked.";
    }

    const fieldError = data?.errors
      ? Object.values(data.errors).flat()[0]
      : undefined;

    if (typeof fieldError === "string") return fieldError;
    if (data?.message) return data.message;
    return "Command could not be dispatched.";
  }
  return "Command could not be dispatched.";
}

/** Human-readable label including teleop direction / arm action */
export function formatCommandLabel(command: Command): string {
  const type = command.command_type;
  const payload = command.payload ?? {};

  if (type === "drive") {
    const direction =
      typeof payload.direction === "string" ? payload.direction : null;
    return direction ? `Drive · ${direction}` : "Drive";
  }

  if (type === "arm_joint") {
    const joint = payload.joint != null ? String(payload.joint) : null;
    const action =
      typeof payload.action === "string" ? payload.action : null;
    if (joint && action) return `Arm joint ${joint} · ${action}`;
    if (joint) return `Arm joint ${joint}`;
    if (action) return `Arm · ${action}`;
    return "Arm joint";
  }

  if (type === "emergency_stop") return "Emergency stop";

  if (type === "move_to") {
    const lat = payload.lat;
    const lng = payload.lng;
    if (typeof lat === "number" && typeof lng === "number") {
      return `Move to · ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
    return "Move to";
  }

  if (type === "activate_siren") return "Siren";
  if (type === "return_home") return "Return home";
  if (type === "suppress") return "Suppress";
  if (type === "stop") return "Stop";

  return type.replaceAll("_", " ");
}
