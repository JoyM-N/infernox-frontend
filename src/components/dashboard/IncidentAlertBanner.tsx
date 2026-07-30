"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Flame } from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { useIncidents } from "@/hooks/useReverb";
import { commandErrorMessage, sendRobotCommand } from "@/lib/commands";
import { formatCoord, formatTimeAgo } from "@/lib/format";
import { updateIncident } from "@/lib/incidents";
import { useOperationsStore } from "@/store/operationsStore";
import type { Incident } from "@/types/operations";

function pickCriticalIncident(incidents: Incident[]): Incident | null {
  if (incidents.length === 0) return null;
  const ranked = [...incidents].sort((a, b) => {
    const severityRank = (value: string) => {
      if (value === "critical") return 0;
      if (value === "high") return 1;
      if (value === "medium") return 2;
      return 3;
    };
    const bySeverity =
      severityRank(a.severity.value) - severityRank(b.severity.value);
    if (bySeverity !== 0) return bySeverity;
    return (
      new Date(b.detected_at ?? 0).getTime() -
      new Date(a.detected_at ?? 0).getTime()
    );
  });
  return ranked[0] ?? null;
}

export function IncidentAlertBanner() {
  const router = useRouter();
  const incidents = useIncidents({ activeOnly: true });
  const setSelectedRobotId = useOperationsStore((s) => s.setSelectedRobotId);
  const applyIncidentUpdated = useOperationsStore((s) => s.applyIncidentUpdated);
  const [collapsed, setCollapsed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const incident = useMemo(
    () => pickCriticalIncident(incidents),
    [incidents]
  );

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (incident) setCollapsed(false);
  }, [incident?.id]);

  if (!incident) return null;

  const robotLabel =
    incident.robot?.serial_number ?? `Robot #${incident.robot_id}`;

  async function investigate() {
    setBusy(true);
    const toastId = toast.loading("Updating incident…");
    try {
      const updated = await updateIncident(incident!.id, {
        status: "investigating",
      });
      applyIncidentUpdated({ incident: updated });
      setSelectedRobotId(incident!.robot_id);
      toast.success("Incident marked investigating", { id: toastId });
      router.push(`/dashboard/incidents/${incident!.id}`);
    } catch (error) {
      toast.error("Could not update incident", {
        id: toastId,
        description: isAxiosError(error)
          ? error.response?.data?.message ??
            Object.values(error.response?.data?.errors ?? {}).flat()[0]
          : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  async function dispatch() {
    setBusy(true);
    const toastId = toast.loading("Dispatching suppress…");
    try {
      await sendRobotCommand({
        robotId: incident!.robot_id,
        commandType: "suppress",
        incidentId: incident!.id,
        payload: {},
      });
      setSelectedRobotId(incident!.robot_id);
      toast.success("Suppress dispatched", { id: toastId });
    } catch (error) {
      toast.error("Dispatch failed", {
        id: toastId,
        description: commandErrorMessage(error),
      });
    } finally {
      setBusy(false);
    }
  }

  if (collapsed) {
    return (
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="flex items-center gap-2 rounded-full border border-red-900/60 bg-red-950/40 px-4 py-1.5 text-xs text-red-300 transition hover:bg-red-950/70"
        >
          <Flame className="h-3.5 w-3.5" />
          Critical incident active
          <ChevronDown className="h-3.5 w-3.5 rotate-180" />
        </button>
      </div>
    );
  }

  return (
    <div className="critical-alert-glow relative animate-slide-up rounded-xl border border-red-800/70 bg-red-950/25 p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-red-600/20 text-red-400">
            <Flame className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-red-300 sm:text-base">
              Critical incident — {robotLabel}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-void-400 sm:text-sm">
              Peak temp{" "}
              {incident.peak_temperature != null
                ? `${incident.peak_temperature}°C`
                : "—"}{" "}
              · Smoke{" "}
              {incident.peak_smoke_level != null
                ? `${incident.peak_smoke_level} ppm`
                : "—"}{" "}
              · Location: {formatCoord(incident.location?.lat)},{" "}
              {formatCoord(incident.location?.lng)} · Detected{" "}
              {formatTimeAgo(incident.detected_at, now)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-stretch sm:self-center">
          <button
            type="button"
            disabled={busy}
            onClick={() => void investigate()}
            className="rounded-lg border border-flame-600/70 px-3 py-2 text-sm font-medium text-flame-400 transition hover:bg-flame-950/40 disabled:opacity-50"
          >
            Investigate
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void dispatch()}
            className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-500 disabled:opacity-50"
          >
            Dispatch
          </button>
        </div>
      </div>

      <button
        type="button"
        aria-label="Collapse alert"
        onClick={() => setCollapsed(true)}
        className="absolute -bottom-3 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border border-void-700 bg-void-900 text-void-400 transition hover:text-white"
      >
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
