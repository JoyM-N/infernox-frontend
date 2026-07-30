"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  disconnectReverb,
  getConnectionStatus,
  getReverb,
  subscribeConnectionStatus,
  subscribePrivateChannel,
  unsubscribePrivateChannel,
} from "@/lib/reverb";
import { useOperationsStore } from "@/store/operationsStore";
import type {
  Command,
  CommandDispatchedEvent,
  ConnectionStatus,
  Incident,
  IncidentOpenedEvent,
  IncidentUpdatedEvent,
  Robot,
  RobotStatusChangedEvent,
  TelemetryReading,
  TelemetryReceivedEvent,
} from "@/types/operations";

const OPERATIONS_CHANNEL = "operations.dashboard";

/** Live Reverb connection status for UI chrome (navbar Live pill). */
export function useConnectionStatus(): ConnectionStatus {
  return useSyncExternalStore(
    subscribeConnectionStatus,
    getConnectionStatus,
    () => "disconnected" as ConnectionStatus
  );
}

/**
 * Bind a callback to a private channel event.
 * Channel name without the `private-` prefix (e.g. `operations.dashboard`).
 * Event name as broadcastAs (e.g. `telemetry.received`).
 */
export function useChannel<T = unknown>(
  channelName: string | null,
  eventName: string,
  callback: (data: T) => void
) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    if (!channelName) return;

    getReverb();
    const channel = subscribePrivateChannel(channelName);

    const handler = (data: T) => {
      callbackRef.current(data);
    };

    channel.bind(`.${eventName}`, handler);
    channel.bind(eventName, handler);

    return () => {
      channel.unbind(`.${eventName}`, handler);
      channel.unbind(eventName, handler);
      unsubscribePrivateChannel(channelName);
    };
  }, [channelName, eventName]);
}

/**
 * Hydrate HTTP snapshot + subscribe to dashboard live events.
 * Mount once inside the authenticated dashboard shell.
 */
export function useOperationsLive(enabled: boolean) {
  const hydrate = useOperationsStore((s) => s.hydrate);
  const reset = useOperationsStore((s) => s.reset);
  const applyTelemetry = useOperationsStore((s) => s.applyTelemetry);
  const applyIncidentOpened = useOperationsStore((s) => s.applyIncidentOpened);
  const applyIncidentUpdated = useOperationsStore((s) => s.applyIncidentUpdated);
  const applyCommandDispatched = useOperationsStore((s) => s.applyCommandDispatched);
  const applyRobotStatusChanged = useOperationsStore((s) => s.applyRobotStatusChanged);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!enabled) {
      disconnectReverb();
      reset();
      setReady(false);
      return;
    }

    let cancelled = false;

    void (async () => {
      await hydrate();
      if (cancelled) return;
      getReverb();
      setReady(true);
    })();

    return () => {
      cancelled = true;
      disconnectReverb();
      reset();
      setReady(false);
    };
  }, [enabled, hydrate, reset]);

  useChannel<TelemetryReceivedEvent>(
    ready ? OPERATIONS_CHANNEL : null,
    "telemetry.received",
    applyTelemetry
  );

  useChannel<IncidentOpenedEvent>(
    ready ? OPERATIONS_CHANNEL : null,
    "incident.opened",
    applyIncidentOpened
  );

  useChannel<IncidentUpdatedEvent>(
    ready ? OPERATIONS_CHANNEL : null,
    "incident.updated",
    applyIncidentUpdated
  );

  useChannel<CommandDispatchedEvent>(
    ready ? OPERATIONS_CHANNEL : null,
    "command.dispatched",
    applyCommandDispatched
  );

  useChannel<RobotStatusChangedEvent>(
    ready ? OPERATIONS_CHANNEL : null,
    "robot.status_changed",
    applyRobotStatusChanged
  );
}

/** Optional per-robot channel for focused detail views. */
export function useRobotChannel(robotId: string | null) {
  const applyTelemetry = useOperationsStore((s) => s.applyTelemetry);
  const applyIncidentOpened = useOperationsStore((s) => s.applyIncidentOpened);
  const applyIncidentUpdated = useOperationsStore((s) => s.applyIncidentUpdated);
  const applyCommandDispatched = useOperationsStore((s) => s.applyCommandDispatched);

  const channelName = robotId ? `robot.${robotId}` : null;

  useChannel<TelemetryReceivedEvent>(channelName, "telemetry.received", applyTelemetry);
  useChannel<IncidentOpenedEvent>(channelName, "incident.opened", applyIncidentOpened);
  useChannel<IncidentUpdatedEvent>(channelName, "incident.updated", applyIncidentUpdated);
  useChannel<CommandDispatchedEvent>(
    channelName,
    "command.dispatched",
    applyCommandDispatched
  );
}

export function useRobots(): Robot[] {
  return useOperationsStore((s) => s.robots);
}

export function useSelectedRobot(): Robot | null {
  return useOperationsStore((s) => {
    if (!s.selectedRobotId) return null;
    return s.robots.find((r) => r.id === s.selectedRobotId) ?? null;
  });
}

export function useTelemetry(robotId?: string | null): TelemetryReading | null {
  return useOperationsStore((s) => {
    const id = robotId ?? s.selectedRobotId;
    if (!id) return null;
    return s.telemetryByRobotId[id] ?? null;
  });
}

export function useIncidents(options?: { activeOnly?: boolean }): Incident[] {
  const activeOnly = options?.activeOnly ?? false;
  const incidents = useOperationsStore((s) => s.incidents);
  return useMemo(
    () => (activeOnly ? incidents.filter((i) => i.is_active) : incidents),
    [incidents, activeOnly]
  );
}

export function useCommands(robotId?: string | null): Command[] {
  const commands = useOperationsStore((s) => s.commands);
  return useMemo(
    () => (robotId ? commands.filter((c) => c.robot_id === robotId) : commands),
    [commands, robotId]
  );
}

export function useActiveIncidentCount(): number {
  return useOperationsStore(
    (s) => s.incidents.reduce((count, i) => count + (i.is_active ? 1 : 0), 0)
  );
}

export { disconnectReverb };
