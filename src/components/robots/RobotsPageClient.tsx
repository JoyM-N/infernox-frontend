"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { useRobots } from "@/hooks/useReverb";
import { useIsSuperAdmin } from "@/hooks/usePermissions";
import { useClientPagination } from "@/hooks/useClientPagination";
import { formatCoord, formatTimeAgo } from "@/lib/format";
import { BatteryBadge, RobotStatusBadge } from "@/components/robots/RobotBadges";
import { ProvisionRobotModal } from "@/components/robots/ProvisionRobotModal";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { useOperationsStore } from "@/store/operationsStore";

export function RobotsPageClient() {
  const robots = useRobots();
  const isSuperAdmin = useIsSuperAdmin();
  const setSelectedRobotId = useOperationsStore((s) => s.setSelectedRobotId);
  const isHydrating = useOperationsStore((s) => s.isHydrating);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [provisionOpen, setProvisionOpen] = useState(false);
  const [now] = useState(() => Date.now());

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return robots.filter((robot) => {
      const matchesSearch =
        !q ||
        robot.name.toLowerCase().includes(q) ||
        robot.serial_number.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "online" && robot.is_online) ||
        (statusFilter === "offline" && !robot.is_online) ||
        robot.status.value === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [robots, search, statusFilter]);

  const pagination = useClientPagination(
    filtered,
    10,
    `${search}:${statusFilter}`
  );

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-medium text-white">Robots</h1>
          <p className="mt-1 text-sm text-void-400">
            Fleet units, live status, and command access
          </p>
        </div>
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setProvisionOpen(true)}
            className="btn-flame inline-flex items-center justify-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Provision robot
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-void-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or serial…"
            className="w-full rounded-lg border border-void-700 bg-void-950 py-2.5 pl-9 pr-3 text-sm text-white outline-none focus:border-flame-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-void-700 bg-void-950 px-3 py-2.5 text-sm text-white outline-none focus:border-flame-500"
        >
          <option value="all">All statuses</option>
          <option value="online">Online</option>
          <option value="offline">Offline</option>
          <option value="idle">Idle</option>
          <option value="active">Active</option>
          <option value="error">Error</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {isHydrating && robots.length === 0 ? (
          <p className="px-5 py-10 text-sm text-void-500">Loading fleet…</p>
        ) : filtered.length === 0 ? (
          <p className="px-5 py-10 text-sm text-void-500">
            No robots match your filters.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-void-800 text-xs uppercase tracking-wider text-void-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Unit</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Battery</th>
                    <th className="px-5 py-3 font-medium">Location</th>
                    <th className="px-5 py-3 font-medium">Last seen</th>
                    <th className="px-5 py-3 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {pagination.pageItems.map((robot) => (
                    <tr
                      key={robot.id}
                      className="border-b border-void-900/80 transition hover:bg-void-900/40 last:border-0"
                    >
                      <td className="px-5 py-3">
                        <p className="font-medium text-white">
                          {robot.serial_number}
                        </p>
                        <p className="text-xs text-void-400">
                          {robot.name}
                          {robot.model ? ` · ${robot.model}` : ""}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <RobotStatusBadge robot={robot} />
                      </td>
                      <td className="px-5 py-3">
                        <BatteryBadge level={robot.battery_level} />
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-void-400">
                        {robot.location
                          ? `${formatCoord(robot.location.lat)}, ${formatCoord(robot.location.lng)}`
                          : "—"}
                      </td>
                      <td className="px-5 py-3 text-xs text-void-400">
                        {formatTimeAgo(robot.last_seen_at, now)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/dashboard/robots/${robot.id}`}
                          onClick={() => setSelectedRobotId(robot.id)}
                          className="text-sm text-flame-400 transition hover:text-flame-300"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.totalItems}
              from={pagination.from}
              to={pagination.to}
              onPageChange={pagination.setPage}
              label="robots"
            />
          </>
        )}
      </div>

      <ProvisionRobotModal
        open={provisionOpen}
        onClose={() => setProvisionOpen(false)}
        onProvisioned={() => undefined}
      />
    </div>
  );
}
