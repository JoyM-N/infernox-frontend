"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  useCommands,
  useConnectionStatus,
  useIncidents,
} from "@/hooks/useReverb";
import { useOperationsStore } from "@/store/operationsStore";
import { useNotificationStore } from "@/store/notificationStore";

/**
 * Toast alerts + notification center entries for live events
 * after the initial hydrate snapshot.
 */
export function useLiveAlerts(enabled: boolean) {
  const incidents = useIncidents();
  const commands = useCommands();
  const connectionStatus = useConnectionStatus();
  const telemetryByRobotId = useOperationsStore((s) => s.telemetryByRobotId);
  const robots = useOperationsStore((s) => s.robots);
  const isHydrating = useOperationsStore((s) => s.isHydrating);
  const pushNotification = useNotificationStore((s) => s.push);
  const clearNotifications = useNotificationStore((s) => s.clear);

  const seenIncidents = useRef(new Set<string>());
  const seenCommands = useRef(new Set<string>());
  const seenReadings = useRef(new Set<string>());
  const primed = useRef(false);
  const lastConnection = useRef(connectionStatus);

  useEffect(() => {
    if (!enabled) {
      seenIncidents.current.clear();
      seenCommands.current.clear();
      seenReadings.current.clear();
      primed.current = false;
      clearNotifications();
    }
  }, [enabled, clearNotifications]);

  useEffect(() => {
    if (!enabled || isHydrating || primed.current) return;

    for (const incident of incidents) {
      seenIncidents.current.add(incident.id);
    }
    for (const command of commands) {
      seenCommands.current.add(command.id);
    }
    for (const reading of Object.values(telemetryByRobotId)) {
      seenReadings.current.add(reading.id);
    }
    primed.current = true;
  }, [enabled, isHydrating, incidents, commands, telemetryByRobotId]);

  useEffect(() => {
    if (!enabled || !primed.current) {
      lastConnection.current = connectionStatus;
      return;
    }
    if (lastConnection.current === connectionStatus) return;

    if (connectionStatus === "connected") {
      toast.success("Realtime connected", {
        description: "Live telemetry and alerts are streaming.",
      });
      pushNotification({
        id: `system-connected-${Date.now()}`,
        type: "system",
        title: "Realtime connected",
        description: "Live telemetry and alerts are streaming.",
      });
    } else if (
      connectionStatus === "disconnected" ||
      connectionStatus === "unavailable" ||
      connectionStatus === "failed"
    ) {
      toast.error("Realtime offline", {
        description: "Reconnecting to the operations feed…",
      });
      pushNotification({
        id: `system-offline-${Date.now()}`,
        type: "system",
        title: "Realtime offline",
        description: "Reconnecting to the operations feed…",
      });
    }

    lastConnection.current = connectionStatus;
  }, [connectionStatus, enabled, pushNotification]);

  useEffect(() => {
    if (!enabled || !primed.current) return;

    for (const incident of incidents) {
      if (seenIncidents.current.has(incident.id)) continue;
      seenIncidents.current.add(incident.id);

      const robot =
        incident.robot?.serial_number ??
        robots.find((r) => r.id === incident.robot_id)?.serial_number ??
        `Robot #${incident.robot_id}`;

      const title = `Incident opened — ${robot}`;
      const description = `${incident.severity.label} · ${incident.status.label}`;
      const href = `/dashboard/incidents/${incident.id}`;

      pushNotification({
        id: `incident-${incident.id}`,
        type: "incident",
        title,
        description,
        href,
      });

      toast.error(title, {
        description,
        duration: 8000,
        action: {
          label: "Open",
          onClick: () => {
            window.location.assign(href);
          },
        },
      });
    }
  }, [incidents, robots, enabled, pushNotification]);

  useEffect(() => {
    if (!enabled || !primed.current) return;

    for (const command of commands) {
      if (seenCommands.current.has(command.id)) continue;
      seenCommands.current.add(command.id);

      const robot =
        robots.find((r) => r.id === command.robot_id)?.serial_number ??
        `Robot #${command.robot_id}`;

      const title = `Command · ${command.command_type}`;
      const description = `${robot} · ${command.status.label}`;
      const href = `/dashboard/robots/${command.robot_id}`;

      pushNotification({
        id: `command-${command.id}`,
        type: "command",
        title,
        description,
        href,
      });

      toast.message(title, {
        description,
        duration: 4000,
      });
    }
  }, [commands, robots, enabled, pushNotification]);

  useEffect(() => {
    if (!enabled || !primed.current) return;

    for (const reading of Object.values(telemetryByRobotId)) {
      if (!reading.fire_detected) continue;
      if (seenReadings.current.has(reading.id)) continue;
      seenReadings.current.add(reading.id);

      const robot =
        robots.find((r) => r.id === reading.robot_id)?.serial_number ??
        `Robot #${reading.robot_id}`;

      const title = `Fire detected — ${robot}`;
      const description = `Temp ${reading.temperature ?? "—"}°C · Smoke ${reading.smoke_level ?? "—"} ppm`;
      const href = `/dashboard/robots/${reading.robot_id}`;

      pushNotification({
        id: `fire-${reading.id}`,
        type: "fire",
        title,
        description,
        href,
      });

      toast.warning(title, {
        description,
        duration: 7000,
        action: {
          label: "Open",
          onClick: () => {
            window.location.assign(href);
          },
        },
      });
    }
  }, [telemetryByRobotId, robots, enabled, pushNotification]);
}
