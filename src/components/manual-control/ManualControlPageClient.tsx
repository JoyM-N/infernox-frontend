"use client";

import { useMemo } from "react";
import { TELEOP_COMMAND_TYPES } from "@/lib/commands";
import { useRobots } from "@/hooks/useReverb";
import { LoadingState } from "@/components/ui/LoadingState";
import { CommandHistory } from "@/components/robots/CommandHistory";
import { TeleopPanel } from "@/components/robots/TeleopPanel";
import { useOperationsStore } from "@/store/operationsStore";

export function ManualControlPageClient() {
  const robots = useRobots();
  const isHydrating = useOperationsStore((s) => s.isHydrating);
  const selectedRobotId = useOperationsStore((s) => s.selectedRobotId);
  const setSelectedRobotId = useOperationsStore((s) => s.setSelectedRobotId);

  const robot = useMemo(() => {
    if (robots.length === 0) return null;
    return (
      robots.find((r) => r.id === selectedRobotId) ??
      robots.find((r) => r.is_available) ??
      robots[0]
    );
  }, [robots, selectedRobotId]);

  if (isHydrating && robots.length === 0) {
    return <LoadingState label="Loading manual control…" />;
  }

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <div>
        <h1 className="text-xl font-medium text-white">Manual control</h1>
        <p className="mt-1 text-sm text-void-400">
          Drive, arm joints, and emergency stop from any operator console
        </p>
      </div>

      {robots.length === 0 ? (
        <div className="card p-8">
          <p className="text-sm text-void-500">No robots in the fleet yet.</p>
        </div>
      ) : (
        <>
          <label className="block max-w-sm">
            <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
              Control robot
            </span>
            <select
              value={robot?.id ?? ""}
              onChange={(e) => setSelectedRobotId(e.target.value || null)}
              className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2.5 text-sm text-white outline-none focus:border-flame-500"
            >
              {robots.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.serial_number} — {item.name}
                  {!item.is_available ? " (unavailable)" : ""}
                </option>
              ))}
            </select>
          </label>

          {robot && (
            <>
              <TeleopPanel robot={robot} />
              <CommandHistory
                robotId={robot.id}
                title="Manual control history"
                description="Drive direction, arm joint actions, and emergency stop for this unit"
                filterTypes={TELEOP_COMMAND_TYPES}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
