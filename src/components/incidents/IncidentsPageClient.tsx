"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { useIncidents, useRobots } from "@/hooks/useReverb";
import { useClientPagination } from "@/hooks/useClientPagination";
import { formatCoord, formatTimeAgo } from "@/lib/format";
import { fetchIncidents } from "@/lib/incidents";
import { PaginationBar } from "@/components/ui/PaginationBar";
import type { Incident } from "@/types/operations";

function severityClass(value: string) {
  if (value === "critical") return "text-red-400";
  if (value === "high") return "text-flame-400";
  if (value === "medium") return "text-amber-400";
  return "text-void-300";
}

export function IncidentsPageClient() {
  const liveActive = useIncidents({ activeOnly: true });
  const robots = useRobots();
  const [scope, setScope] = useState<"active" | "all" | "resolved">("active");
  const [severity, setSeverity] = useState("all");
  const [search, setSearch] = useState("");
  const [remote, setRemote] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (scope === "active") return;
    let cancelled = false;
    setLoading(true);
    const params =
      scope === "resolved"
        ? { status: "resolved", per_page: 100 }
        : { per_page: 100 };
    void fetchIncidents(params)
      .then((items) => {
        if (!cancelled) setRemote(items);
      })
      .catch(() => {
        if (!cancelled) {
          setRemote([]);
          toast.error("Failed to load incidents");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [scope]);

  const baseList = scope === "active" ? liveActive : remote;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseList.filter((incident) => {
      if (severity !== "all" && incident.severity.value !== severity) {
        return false;
      }
      if (scope === "resolved") {
        if (
          incident.status.value !== "resolved" &&
          incident.status.value !== "false_alarm"
        ) {
          return false;
        }
      }
      if (!q) return true;

      const robot =
        incident.robot ?? robots.find((r) => r.id === incident.robot_id);
      const haystack = [
        incident.id,
        incident.status.label,
        incident.status.value,
        incident.severity.label,
        incident.severity.value,
        incident.fire_type?.label,
        incident.fire_type?.value,
        incident.assigned_operator?.name,
        robot?.serial_number,
        robot?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [baseList, severity, scope, search, robots]);

  const pagination = useClientPagination(
    filtered,
    10,
    `${scope}:${severity}:${search}`
  );

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <div>
        <h1 className="text-xl font-medium text-white">Incidents</h1>
        <p className="mt-1 text-sm text-void-400">
          Active and historical fire events across the fleet
        </p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-void-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by robot, status, severity, assignee…"
            className="w-full rounded-lg border border-void-700 bg-void-950 py-2.5 pl-9 pr-3 text-sm text-white outline-none focus:border-flame-500"
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex rounded-lg border border-void-700 p-1">
            {(
              [
                ["active", "Active"],
                ["all", "All"],
                ["resolved", "Resolved"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setScope(value)}
                className={`rounded-md px-3 py-1.5 text-sm transition ${
                  scope === value
                    ? "bg-void-800 text-white"
                    : "text-void-400 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
          >
            <option value="all">All severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="px-5 py-10 text-sm text-void-500">Loading incidents…</p>
        ) : filtered.length === 0 ? (
          <p className="px-5 py-10 text-sm text-void-500">
            No incidents match your filters.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-void-800 text-xs uppercase tracking-wider text-void-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Incident</th>
                    <th className="px-5 py-3 font-medium">Robot</th>
                    <th className="px-5 py-3 font-medium">Severity</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Assigned</th>
                    <th className="px-5 py-3 font-medium">Peak</th>
                    <th className="px-5 py-3 font-medium">Detected</th>
                    <th className="px-5 py-3 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {pagination.pageItems.map((incident) => {
                    const robot =
                      incident.robot ??
                      robots.find((r) => r.id === incident.robot_id);
                    return (
                      <tr
                        key={incident.id}
                        className="border-b border-void-900/80 transition hover:bg-void-900/40 last:border-0"
                      >
                        <td className="px-5 py-3 font-medium text-white">
                          #{incident.id.slice(0, 8)}
                          {incident.fire_type && (
                            <p className="text-xs font-normal text-void-400">
                              {incident.fire_type.label}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3 text-xs text-void-300">
                          {robot?.serial_number ??
                            `Robot #${incident.robot_id}`}
                        </td>
                        <td
                          className={`px-5 py-3 text-xs font-medium ${severityClass(incident.severity.value)}`}
                        >
                          {incident.severity.label}
                        </td>
                        <td className="px-5 py-3 text-xs text-void-300">
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            {incident.status.label}
                            {incident.is_locked && (
                              <span className="rounded-full border border-amber-800/60 bg-amber-950/40 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-amber-300">
                                Locked
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs text-void-400">
                          {incident.assigned_operator?.name ?? "—"}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-void-400">
                          {incident.peak_temperature != null
                            ? `${incident.peak_temperature}°C`
                            : "—"}
                          {" · "}
                          {incident.peak_smoke_level != null
                            ? `${incident.peak_smoke_level} ppm`
                            : "—"}
                        </td>
                        <td className="px-5 py-3 text-xs text-void-400">
                          <p>{formatTimeAgo(incident.detected_at, now)}</p>
                          <p className="font-mono text-[11px]">
                            {formatCoord(incident.location?.lat)},{" "}
                            {formatCoord(incident.location?.lng)}
                          </p>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            href={`/dashboard/incidents/${incident.id}`}
                            className="text-sm text-flame-400 transition hover:text-flame-300"
                          >
                            Open
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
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
              label="incidents"
            />
          </>
        )}
      </div>
    </div>
  );
}
