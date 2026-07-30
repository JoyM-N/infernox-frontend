"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { GENERAL_COMMAND_TYPES } from "@/lib/commands";
import { useRobots } from "@/hooks/useReverb";
import { LoadingState } from "@/components/ui/LoadingState";
import { CommandHistory } from "@/components/robots/CommandHistory";
import { RobotCommandPanel } from "@/components/robots/RobotCommandPanel";
import { useOperationsStore } from "@/store/operationsStore";

export function CommandsPageClient() {
  const robots = useRobots();
  const isHydrating = useOperationsStore((s) => s.isHydrating);
  const selectedRobotId = useOperationsStore((s) => s.selectedRobotId);
  const setSelectedRobotId = useOperationsStore((s) => s.setSelectedRobotId);
  const incidents = useOperationsStore((s) => s.incidents);
  const [robotSearch, setRobotSearch] = useState("");

  const filteredRobots = useMemo(() => {
    const q = robotSearch.trim().toLowerCase();
    if (!q) return robots;
    return robots.filter(
      (robot) =>
        robot.name.toLowerCase().includes(q) ||
        robot.serial_number.toLowerCase().includes(q)
    );
  }, [robots, robotSearch]);

  const robot = useMemo(() => {
    if (filteredRobots.length === 0) return null;
    return (
      filteredRobots.find((r) => r.id === selectedRobotId) ??
      filteredRobots.find((r) => r.is_available) ??
      filteredRobots[0]
    );
  }, [filteredRobots, selectedRobotId]);

  const relatedIncident = useMemo(() => {
    if (!robot) return null;
    return (
      incidents.find((i) => i.robot_id === robot.id && i.is_active) ?? null
    );
  }, [incidents, robot]);

  if (isHydrating && robots.length === 0) {
    return <LoadingState label="Loading commands…" />;
  }

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <div>
        <h1 className="text-xl font-medium text-white">Commands</h1>
        <p className="mt-1 text-sm text-void-400">
          Mission controls — suppress, return home, siren, stop, and move to
        </p>
      </div>

      {robots.length === 0 ? (
        <div className="card p-8">
          <p className="text-sm text-void-500">No robots in the fleet yet.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-void-500" />
              <input
                value={robotSearch}
                onChange={(e) => setRobotSearch(e.target.value)}
                placeholder="Search robots…"
                className="w-full rounded-lg border border-void-700 bg-void-950 py-2.5 pl-9 pr-3 text-sm text-white outline-none focus:border-flame-500"
              />
            </div>
            <label className="block flex-1 sm:max-w-sm">
              <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
                Target robot
              </span>
              <select
                value={robot?.id ?? ""}
                onChange={(e) => setSelectedRobotId(e.target.value || null)}
                className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2.5 text-sm text-white outline-none focus:border-flame-500"
              >
                {filteredRobots.length === 0 ? (
                  <option value="">No robots match search</option>
                ) : (
                  filteredRobots.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.serial_number} — {item.name}
                      {!item.is_available ? " (unavailable)" : ""}
                    </option>
                  ))
                )}
              </select>
            </label>
          </div>

          {robot && (
            <>
              <RobotCommandPanel robot={robot} incident={relatedIncident} />
              <CommandHistory
                robotId={robot.id}
                title="General command history"
                description="Suppress, return home, siren, stop, and move-to for this unit"
                filterTypes={GENERAL_COMMAND_TYPES}
                showSearch
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
