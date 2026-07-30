"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCommands, useIncidents, useRobots } from "@/hooks/useReverb";
import { useOperationsStore } from "@/store/operationsStore";

export function AnalyticsPageClient() {
  const robots = useRobots();
  const incidents = useIncidents();
  const commands = useCommands();
  const telemetryByRobotId = useOperationsStore((s) => s.telemetryByRobotId);

  const batteryData = robots.map((robot) => ({
    name: robot.serial_number.replace("INFERNOX-", "IX-"),
    battery: robot.battery_level ?? telemetryByRobotId[robot.id]?.battery_level ?? 0,
    online: robot.is_online ? 1 : 0,
  }));

  const tempData = robots.map((robot) => ({
    name: robot.serial_number.replace("INFERNOX-", "IX-"),
    temperature: telemetryByRobotId[robot.id]?.temperature ?? 0,
    smoke: telemetryByRobotId[robot.id]?.smoke_level ?? 0,
  }));

  const severityCounts = ["critical", "high", "medium", "low"].map((value) => ({
    name: value,
    count: incidents.filter((i) => i.severity.value === value).length,
  }));

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <div>
        <h1 className="text-xl font-medium text-white">Analytics</h1>
        <p className="mt-1 text-sm text-void-400">
          Snapshot trends from the live operations feed
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-void-400">Fleet</p>
          <p className="mt-2 text-2xl font-semibold text-white">{robots.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-void-400">Online</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-400">
            {robots.filter((r) => r.is_online).length}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-void-400">
            Incidents
          </p>
          <p className="mt-2 text-2xl font-semibold text-red-400">
            {incidents.length}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-void-400">
            Commands
          </p>
          <p className="mt-2 text-2xl font-semibold text-smoke-400">
            {commands.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 text-sm font-medium text-white">Battery levels</h2>
          <div className="h-64">
            {batteryData.length === 0 ? (
              <p className="text-sm text-void-500">No robot data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={batteryData}>
                  <CartesianGrid stroke="#262626" vertical={false} />
                  <XAxis dataKey="name" stroke="#737373" fontSize={11} />
                  <YAxis stroke="#737373" fontSize={11} domain={[0, 100]} />
                  <Tooltip
                    cursor={{ fill: "transparent" }}
                    contentStyle={{
                      background: "#171717",
                      border: "1px solid #262626",
                      borderRadius: 8,
                    }}
                  />
                  <Bar dataKey="battery" fill="#f97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-sm font-medium text-white">
            Temperature / smoke
          </h2>
          <div className="h-64">
            {tempData.length === 0 ? (
              <p className="text-sm text-void-500">Awaiting telemetry…</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tempData}>
                  <CartesianGrid stroke="#262626" vertical={false} />
                  <XAxis dataKey="name" stroke="#737373" fontSize={11} />
                  <YAxis stroke="#737373" fontSize={11} />
                  <Tooltip
                    cursor={{ fill: "transparent" }}
                    contentStyle={{
                      background: "#171717",
                      border: "1px solid #262626",
                      borderRadius: 8,
                    }}
                  />
                  <Bar
                    dataKey="temperature"
                    fill="#fb923c"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="smoke"
                    fill="#3b82f6"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-5 xl:col-span-2">
          <h2 className="mb-4 text-sm font-medium text-white">
            Incidents by severity
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityCounts}>
                <CartesianGrid stroke="#262626" vertical={false} />
                <XAxis dataKey="name" stroke="#737373" fontSize={11} />
                <YAxis stroke="#737373" fontSize={11} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "transparent" }}
                  contentStyle={{
                    background: "#171717",
                    border: "1px solid #262626",
                    borderRadius: 8,
                  }}
                />
                <Bar
                  dataKey="count"
                  fill="#ef4444"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
