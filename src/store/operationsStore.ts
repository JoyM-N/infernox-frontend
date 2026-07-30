import { create } from "zustand";
import api from "@/lib/api";
import type {
  Command,
  CommandDispatchedEvent,
  Incident,
  IncidentOpenedEvent,
  IncidentUpdatedEvent,
  Robot,
  RobotStatusChangedEvent,
  TelemetryReading,
  TelemetryReceivedEvent,
} from "@/types/operations";

type Paginated<T> = {
  data: T[];
};

type OperationsState = {
  robots: Robot[];
  telemetryByRobotId: Record<string, TelemetryReading>;
  incidents: Incident[];
  commands: Command[];
  selectedRobotId: string | null;
  isHydrating: boolean;
  hydrateError: string | null;

  hydrate: () => Promise<void>;
  reset: () => void;
  setSelectedRobotId: (id: string | null) => void;

  applyTelemetry: (event: TelemetryReceivedEvent) => void;
  applyIncidentOpened: (event: IncidentOpenedEvent) => void;
  applyIncidentUpdated: (event: IncidentUpdatedEvent) => void;
  applyCommandDispatched: (event: CommandDispatchedEvent) => void;
  applyRobotStatusChanged: (event: RobotStatusChangedEvent) => void;
};

function upsertById<T extends { id: string }>(items: T[], next: T): T[] {
  const index = items.findIndex((item) => item.id === next.id);
  if (index === -1) return [next, ...items];
  const copy = [...items];
  copy[index] = { ...copy[index], ...next };
  return copy;
}

function patchRobotFromTelemetry(
  robots: Robot[],
  reading: TelemetryReading
): Robot[] {
  return robots.map((robot) => {
    if (robot.id !== reading.robot_id) return robot;
    return {
      ...robot,
      battery_level: reading.battery_level ?? robot.battery_level,
      location: reading.location ?? robot.location,
      last_seen_at: reading.recorded_at ?? robot.last_seen_at,
      is_online: true,
    };
  });
}

export const useOperationsStore = create<OperationsState>((set, get) => ({
  robots: [],
  telemetryByRobotId: {},
  incidents: [],
  commands: [],
  selectedRobotId: null,
  isHydrating: false,
  hydrateError: null,

  hydrate: async () => {
    set({ isHydrating: true, hydrateError: null });
    try {
      const [robotsRes, incidentsRes] = await Promise.all([
        api.get<Paginated<Robot>>("/robots", { params: { per_page: 100 } }),
        api.get<Paginated<Incident>>("/incidents", {
          params: { per_page: 50, active: true },
        }),
      ]);

      const robots = robotsRes.data.data ?? [];
      const incidents = incidentsRes.data.data ?? [];
      const selectedRobotId =
        get().selectedRobotId ??
        robots.find((r) => r.is_online)?.id ??
        robots[0]?.id ??
        null;

      // Load recent commands so the log reflects executed/expired, not just Pending
      const commandPages = await Promise.all(
        robots.map((robot) =>
          api
            .get<Paginated<Command>>(`/robots/${robot.id}/commands`, {
              params: { per_page: 20 },
            })
            .then((res) => res.data.data ?? [])
            .catch(() => [] as Command[])
        )
      );

      const commands = commandPages
        .flat()
        .sort(
          (a, b) =>
            new Date(b.issued_at ?? 0).getTime() -
            new Date(a.issued_at ?? 0).getTime()
        )
        .slice(0, 100);

      set({
        robots,
        incidents,
        commands,
        selectedRobotId,
        isHydrating: false,
      });
    } catch {
      set({
        isHydrating: false,
        hydrateError: "Failed to load live operations data.",
      });
    }
  },

  reset: () =>
    set({
      robots: [],
      telemetryByRobotId: {},
      incidents: [],
      commands: [],
      selectedRobotId: null,
      isHydrating: false,
      hydrateError: null,
    }),

  setSelectedRobotId: (id) => set({ selectedRobotId: id }),

  applyTelemetry: ({ reading, robot_id }) =>
    set((state) => ({
      telemetryByRobotId: {
        ...state.telemetryByRobotId,
        [robot_id]: reading,
      },
      robots: patchRobotFromTelemetry(state.robots, reading),
    })),

  applyIncidentOpened: ({ incident }) =>
    set((state) => ({
      incidents: upsertById(state.incidents, incident),
    })),

  applyIncidentUpdated: ({ incident }) =>
    set((state) => {
      const incidents = upsertById(state.incidents, incident);
      return {
        incidents: incident.is_active
          ? incidents
          : incidents.filter((item) => item.id !== incident.id),
      };
    }),

  applyCommandDispatched: ({ command }) =>
    set((state) => {
      const rank: Record<string, number> = {
        pending: 0,
        sent: 1,
        acknowledged: 2,
        executed: 3,
        failed: 3,
        expired: 3,
      };
      const existing = state.commands.find((c) => c.id === command.id);
      if (!existing) {
        return {
          commands: [command, ...state.commands].slice(0, 100),
        };
      }

      const preferIncoming =
        (rank[command.status.value] ?? 0) >= (rank[existing.status.value] ?? 0);
      const preferred = preferIncoming ? command : existing;
      const merged = {
        ...existing,
        ...preferred,
        issued_by: preferred.issued_by ?? existing.issued_by ?? command.issued_by,
      };

      return {
        commands: upsertById(state.commands, merged).slice(0, 100),
      };
    }),

  applyRobotStatusChanged: (event) =>
    set((state) => ({
      robots: state.robots.map((robot) =>
        robot.id === event.robot_id
          ? {
              ...robot,
              serial_number: event.serial_number,
              status: event.status,
              battery_level: event.battery_level,
              is_online: event.is_online,
              last_seen_at: event.last_seen_at,
            }
          : robot
      ),
    })),
}));
