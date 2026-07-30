"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { formatTimeAgo } from "@/lib/format";
import { formatCommandLabel } from "@/lib/commands";
import { fetchRobotCommands } from "@/lib/robots";
import { useCommands } from "@/hooks/useReverb";
import { useClientPagination } from "@/hooks/useClientPagination";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { useOperationsStore } from "@/store/operationsStore";
import type { Command } from "@/types/operations";

const STATUS_RANK: Record<string, number> = {
  pending: 0,
  sent: 1,
  acknowledged: 2,
  executed: 3,
  failed: 3,
  expired: 3,
};

function statusClass(value: string) {
  if (value === "executed") return "text-emerald-400";
  if (value === "failed") return "text-red-400";
  if (value === "acknowledged" || value === "sent") return "text-smoke-400";
  return "text-void-400";
}

/** Keep the more advanced lifecycle status; never let stale Pending overwrite Executed. */
function preferFresherCommand(a: Command, b: Command): Command {
  const aRank = STATUS_RANK[a.status.value] ?? 0;
  const bRank = STATUS_RANK[b.status.value] ?? 0;
  if (bRank !== aRank) return bRank > aRank ? b : a;

  const aTime = new Date(a.executed_at ?? a.acknowledged_at ?? a.issued_at ?? 0).getTime();
  const bTime = new Date(b.executed_at ?? b.acknowledged_at ?? b.issued_at ?? 0).getTime();
  const winner = bTime >= aTime ? b : a;

  // Preserve issuer name if one side is missing it
  if (!winner.issued_by && (a.issued_by || b.issued_by)) {
    return { ...winner, issued_by: a.issued_by ?? b.issued_by };
  }
  return winner;
}

type CommandHistoryProps = {
  robotId: string;
  title?: string;
  description?: string;
  /** When set, only show these command_type values */
  filterTypes?: readonly string[];
  showSearch?: boolean;
};

export function CommandHistory({
  robotId,
  title = "Command history",
  description = "Recent commands issued to this robot",
  filterTypes,
  showSearch = true,
}: CommandHistoryProps) {
  const liveCommands = useCommands(robotId);
  const applyCommandDispatched = useOperationsStore(
    (s) => s.applyCommandDispatched
  );
  const [history, setHistory] = useState<Command[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;

    async function load(isInitial: boolean) {
      if (isInitial) setLoading(true);
      try {
        const commands = await fetchRobotCommands(robotId);
        if (cancelled) return;
        setHistory(commands);
        // Sync store so live merge cannot keep an older Pending
        for (const command of commands) {
          applyCommandDispatched({ command });
        }
      } catch {
        if (!cancelled && isInitial) setHistory([]);
      } finally {
        if (!cancelled && isInitial) setLoading(false);
      }
    }

    void load(true);

    // While any command is in-flight, refresh often so UI cannot stick on Pending
    const id = window.setInterval(() => {
      void load(false);
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [robotId, applyCommandDispatched]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setSearch("");
  }, [robotId]);

  const commands = useMemo(() => {
    const map = new Map<string, Command>();
    for (const command of [...history, ...liveCommands]) {
      if (filterTypes && !filterTypes.includes(command.command_type)) continue;
      const existing = map.get(command.id);
      map.set(
        command.id,
        existing ? preferFresherCommand(existing, command) : command
      );
    }
    return Array.from(map.values()).sort((a, b) => {
      const aTime = new Date(a.issued_at ?? 0).getTime();
      const bTime = new Date(b.issued_at ?? 0).getTime();
      return bTime - aTime;
    });
  }, [history, liveCommands, filterTypes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((command) => {
      const label = formatCommandLabel(command).toLowerCase();
      return (
        label.includes(q) ||
        command.command_type.toLowerCase().includes(q) ||
        command.status.label.toLowerCase().includes(q) ||
        command.status.value.toLowerCase().includes(q) ||
        (command.issued_by?.name?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [commands, search]);

  const pagination = useClientPagination(
    filtered,
    10,
    `${robotId}:${search}:${filterTypes?.join(",") ?? "all"}`
  );

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-void-800 px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-sm font-medium text-white">{title}</h2>
            <p className="mt-1 text-xs text-void-400">{description}</p>
          </div>
          {showSearch && (
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-void-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search commands…"
                className="w-full rounded-lg border border-void-700 bg-void-950 py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-flame-500"
              />
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <p className="px-5 py-8 text-sm text-void-500">Loading history…</p>
      ) : filtered.length === 0 ? (
        <p className="px-5 py-8 text-sm text-void-500">
          {commands.length === 0
            ? "No commands yet."
            : "No commands match your search."}
        </p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-void-800 text-xs uppercase tracking-wider text-void-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Command</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Issued</th>
                  <th className="px-5 py-3 font-medium">By</th>
                </tr>
              </thead>
              <tbody>
                {pagination.pageItems.map((command) => (
                  <tr
                    key={command.id}
                    className="border-b border-void-900/80 last:border-0"
                  >
                    <td className="px-5 py-3 text-xs text-white">
                      <span className="font-medium">
                        {formatCommandLabel(command)}
                      </span>
                      <span className="mt-0.5 block font-mono text-[11px] text-void-500">
                        {command.command_type}
                      </span>
                    </td>
                    <td
                      className={`px-5 py-3 text-xs ${statusClass(command.status.value)}`}
                    >
                      {command.status.label}
                    </td>
                    <td className="px-5 py-3 text-xs text-void-400">
                      {formatTimeAgo(command.issued_at, now)}
                    </td>
                    <td className="px-5 py-3 text-xs text-void-400">
                      {command.issued_by?.name ?? "—"}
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
            label="commands"
          />
        </>
      )}
    </div>
  );
}
