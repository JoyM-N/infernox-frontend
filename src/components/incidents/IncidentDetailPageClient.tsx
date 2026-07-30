"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Lock, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { useCanSendCommands, useIsSuperAdmin } from "@/hooks/usePermissions";
import { useAuthStore } from "@/store/authStore";
import { commandErrorMessage, sendRobotCommand } from "@/lib/commands";
import { formatCoord, formatTimeAgo } from "@/lib/format";
import {
  addIncidentNote,
  assignIncident,
  fetchIncident,
  incidentErrorMessage,
  lockIncident,
  updateIncident,
} from "@/lib/incidents";
import { useOperationsStore } from "@/store/operationsStore";
import type { Incident } from "@/types/operations";

const STATUS_OPTIONS = [
  "open",
  "investigating",
  "suppressing",
  "resolved",
  "false_alarm",
] as const;

const SEVERITY_OPTIONS = ["low", "medium", "high", "critical"] as const;

const FIRE_TYPES = [
  { value: "class_a", label: "Class A — Ordinary combustibles" },
  { value: "class_b", label: "Class B — Flammable liquids" },
  { value: "class_c", label: "Class C — Electrical" },
  { value: "class_d", label: "Class D — Metals" },
  { value: "class_f", label: "Class F — Cooking oils" },
  { value: "unknown", label: "Unknown" },
] as const;

const NOTE_ACTIONS = [
  "acknowledged",
  "dispatched",
  "investigated",
  "suppressed",
  "escalated",
  "resolved",
  "false_alarm",
] as const;

export function IncidentDetailPageClient() {
  const params = useParams<{ id: string }>();
  const incidentId = params.id;
  const canSend = useCanSendCommands();
  const isSuperAdmin = useIsSuperAdmin();
  const currentUser = useAuthStore((s) => s.user);
  const applyIncidentUpdated = useOperationsStore((s) => s.applyIncidentUpdated);
  const applyCommandDispatched = useOperationsStore(
    (s) => s.applyCommandDispatched
  );
  const setSelectedRobotId = useOperationsStore((s) => s.setSelectedRobotId);

  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [severity, setSeverity] = useState("");
  const [fireType, setFireType] = useState("");
  const [note, setNote] = useState("");
  const [actionTaken, setActionTaken] = useState<string>("investigated");
  const [busy, setBusy] = useState(false);
  const [confirmLockOpen, setConfirmLockOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!incidentId) return;
    let cancelled = false;
    setLoading(true);
    void fetchIncident(incidentId)
      .then((data) => {
        if (cancelled) return;
        setIncident(data);
        setStatus(data.status.value);
        setSeverity(data.severity.value);
        setFireType(data.fire_type?.value ?? "");
        setSelectedRobotId(data.robot_id);
      })
      .catch(() => {
        if (!cancelled) setIncident(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [incidentId, setSelectedRobotId]);

  const storeIncident = useOperationsStore((s) =>
    s.incidents.find((item) => item.id === incidentId)
  );

  useEffect(() => {
    if (!storeIncident) return;
    setIncident((prev) => {
      if (!prev || prev.id !== storeIncident.id) return prev;
      return {
        ...prev,
        ...storeIncident,
        updates: storeIncident.updates ?? prev.updates,
        commands: storeIncident.commands ?? prev.commands,
        robot: storeIncident.robot ?? prev.robot,
      };
    });
  }, [storeIncident]);

  async function saveIncident() {
    if (!incident) return;
    if (incident.is_locked) {
      toast.error("Incident is locked");
      return;
    }
    setBusy(true);
    const toastId = toast.loading("Updating incident…");
    try {
      const updated = await updateIncident(incident.id, {
        status,
        severity,
        fire_type: fireType || undefined,
      });
      setIncident(updated);
      applyIncidentUpdated({ incident: updated });
      toast.success("Incident updated", { id: toastId });
    } catch (error) {
      toast.error("Update failed", {
        id: toastId,
        description: incidentErrorMessage(error),
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitNote(e: FormEvent) {
    e.preventDefault();
    if (!incident || !note.trim()) return;
    if (incident.is_locked) {
      toast.error("Incident is locked");
      return;
    }
    setBusy(true);
    const toastId = toast.loading("Logging note…");
    try {
      const update = await addIncidentNote(incident.id, {
        note: note.trim(),
        action_taken: actionTaken,
      });
      // Refresh full incident so auto-assign shows up after acknowledge
      const refreshed = await fetchIncident(incident.id);
      setIncident({
        ...refreshed,
        updates: [update, ...(refreshed.updates ?? [])],
      });
      applyIncidentUpdated({ incident: refreshed });
      setNote("");
      toast.success("Note logged", { id: toastId });
    } catch (error) {
      toast.error("Could not log note", {
        id: toastId,
        description: incidentErrorMessage(error),
      });
    } finally {
      setBusy(false);
    }
  }

  async function takeCharge() {
    if (!incident) return;
    setBusy(true);
    const toastId = toast.loading("Assigning incident…");
    try {
      const updated = await assignIncident(incident.id);
      setIncident(updated);
      applyIncidentUpdated({ incident: updated });
      toast.success("You are now assigned", { id: toastId });
    } catch (error) {
      toast.error("Assign failed", {
        id: toastId,
        description: incidentErrorMessage(error),
      });
    } finally {
      setBusy(false);
    }
  }

  async function confirmAndLock() {
    if (!incident || incident.is_locked) return;
    setBusy(true);
    const toastId = toast.loading("Locking incident…");
    try {
      const updated = await lockIncident(incident.id);
      setIncident(updated);
      applyIncidentUpdated({ incident: updated });
      setConfirmLockOpen(false);
      toast.success("Incident locked", {
        id: toastId,
        description: "Status edits and notes are no longer allowed.",
      });
    } catch (error) {
      toast.error("Lock failed", {
        id: toastId,
        description: incidentErrorMessage(error),
      });
    } finally {
      setBusy(false);
    }
  }

  async function dispatchSuppress() {
    if (!incident) return;
    setBusy(true);
    const toastId = toast.loading("Dispatching suppress…");
    try {
      const command = await sendRobotCommand({
        robotId: incident.robot_id,
        commandType: "suppress",
        incidentId: incident.id,
        payload: {},
      });
      applyCommandDispatched({ command });
      if (!incident.is_locked) {
        const updated = await updateIncident(incident.id, {
          status: "suppressing",
        });
        setIncident(updated);
        applyIncidentUpdated({ incident: updated });
      }
      toast.success("Robot dispatched", { id: toastId });
    } catch (error) {
      toast.error("Dispatch failed", {
        id: toastId,
        description: commandErrorMessage(error),
      });
    } finally {
      setBusy(false);
    }
  }

  if (!incidentId) {
    return <p className="text-sm text-red-400">Invalid incident id.</p>;
  }

  if (loading) {
    return <p className="text-sm text-void-500">Loading incident…</p>;
  }

  if (!incident) {
    return (
      <div className="card p-8">
        <p className="text-white">Incident not found</p>
        <Link
          href="/dashboard/incidents"
          className="mt-3 inline-block text-sm text-flame-400"
        >
          Back to incidents
        </Link>
      </div>
    );
  }

  const robotLabel =
    incident.robot?.serial_number ?? `Robot #${incident.robot_id}`;
  const isLocked = Boolean(incident.is_locked);
  const isAssignedToMe =
    incident.assigned_operator?.id != null &&
    incident.assigned_operator.id === currentUser?.id;

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/dashboard/incidents"
            className="mb-3 inline-flex items-center gap-1.5 text-xs text-void-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Incidents
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-medium text-white">
              Incident #{incident.id.slice(0, 8)}
            </h1>
            {isLocked && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-800/60 bg-amber-950/40 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-amber-300">
                <Lock className="h-3 w-3" />
                Locked
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-void-400">
            {robotLabel} · Detected {formatTimeAgo(incident.detected_at, now)} ·{" "}
            {incident.duration}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/dashboard/robots/${incident.robot_id}`}
            className="btn-ghost"
          >
            Open robot
          </Link>
          <Link
            href="/dashboard/manual-control"
            className="btn-ghost"
            onClick={() => setSelectedRobotId(incident.robot_id)}
          >
            Manual control
          </Link>
          {canSend && incident.is_active && (
            <button
              type="button"
              disabled={busy || isLocked}
              onClick={() => void dispatchSuppress()}
              className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-500 disabled:opacity-50"
            >
              Dispatch suppress
            </button>
          )}
        </div>
      </div>

      <div className="card p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-sm font-medium text-white">
              Accountability & lock
            </h2>
            <p className="mt-1 text-xs text-void-400">
              Assign an operator. Super admins can lock the incident so nobody
              can edit status or add notes (API returns 423).
            </p>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wider text-void-500">
                  Assigned operator
                </dt>
                <dd className="mt-1 text-sm text-white">
                  {incident.assigned_operator?.name ?? "Unassigned"}
                  {isAssignedToMe ? " (you)" : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-void-500">
                  Lock status
                </dt>
                <dd className="mt-1 text-sm text-white">
                  {isLocked ? (
                    <>
                      Locked
                      {incident.locked_by?.name
                        ? ` by ${incident.locked_by.name}`
                        : ""}
                      {incident.locked_at
                        ? ` · ${formatTimeAgo(incident.locked_at, now)}`
                        : ""}
                    </>
                  ) : (
                    "Unlocked — edits allowed"
                  )}
                </dd>
              </div>
            </dl>
          </div>
          <div className="flex flex-wrap gap-2">
            {!incident.assigned_operator && !isLocked && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void takeCharge()}
                className="btn-smoke inline-flex items-center gap-2 disabled:opacity-50"
              >
                <UserCheck className="h-4 w-4" />
                Take charge
              </button>
            )}
            {isSuperAdmin && !isLocked && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmLockOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-700/70 bg-amber-950/30 px-3 py-2 text-sm font-medium text-amber-200 transition hover:bg-amber-950/50 disabled:opacity-50"
              >
                <Lock className="h-4 w-4" />
                Lock incident
              </button>
            )}
          </div>
        </div>
        {isLocked && (
          <p className="mt-4 rounded-lg border border-amber-800/40 bg-amber-950/20 px-3 py-2 text-sm text-amber-200">
            This incident is locked. Classification and notes can no longer be
            edited.
          </p>
        )}
        {!isSuperAdmin && !isLocked && (
          <p className="mt-4 text-xs text-void-500">
            Only a super admin can lock this incident.
          </p>
        )}
      </div>

      {confirmLockOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lock-confirm-title"
        >
          <div className="w-full max-w-md rounded-xl border border-void-700 bg-void-900 p-5 shadow-xl">
            <h3
              id="lock-confirm-title"
              className="text-base font-medium text-white"
            >
              Lock this incident?
            </h3>
            <p className="mt-2 text-sm text-void-300">
              After locking, nobody will be able to edit the classification or
              add operator notes. This is meant to freeze the record — confirm
              only when you are sure.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmLockOpen(false)}
                className="btn-ghost disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void confirmAndLock()}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-700/70 bg-amber-950/40 px-3 py-2 text-sm font-medium text-amber-100 transition hover:bg-amber-950/70 disabled:opacity-50"
              >
                <Lock className="h-4 w-4" />
                Yes, lock incident
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-void-400">
            Severity
          </p>
          <p className="mt-2 text-lg font-medium text-red-300">
            {incident.severity.label}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-void-400">
            Status
          </p>
          <p className="mt-2 text-lg font-medium text-white">
            {incident.status.label}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-void-400">
            Peak temp / smoke
          </p>
          <p className="mt-2 font-mono text-sm text-flame-300">
            {incident.peak_temperature != null
              ? `${incident.peak_temperature}°C`
              : "—"}{" "}
            ·{" "}
            {incident.peak_smoke_level != null
              ? `${incident.peak_smoke_level} ppm`
              : "—"}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-void-400">
            Location
          </p>
          <p className="mt-2 font-mono text-sm text-void-300">
            {formatCoord(incident.location?.lat)},{" "}
            {formatCoord(incident.location?.lng)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-medium text-white">Classification</h2>
          <p className="mt-1 text-xs text-void-400">
            Status, severity, and fire type for extinguisher advice
          </p>

          <fieldset disabled={isLocked || busy} className="mt-4 space-y-3 disabled:opacity-60">
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
                Status
              </span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
              >
                {STATUS_OPTIONS.map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
                Severity
              </span>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
              >
                {SEVERITY_OPTIONS.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
                Fire type
              </span>
              <select
                value={fireType}
                onChange={(e) => setFireType(e.target.value)}
                className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
              >
                <option value="">Select fire type</option>
                {FIRE_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>

            {incident.recommended_extinguisher && (
              <div className="rounded-lg border border-flame-800/40 bg-flame-950/20 p-3">
                <p className="text-xs uppercase tracking-wider text-void-400">
                  Recommended extinguisher
                </p>
                <p className="mt-1 text-sm text-flame-300">
                  {incident.recommended_extinguisher}
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={busy || isLocked}
              onClick={() => void saveIncident()}
              className="btn-flame disabled:opacity-50"
            >
              Save changes
            </button>
          </fieldset>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-medium text-white">Operator notes</h2>
          <p className="mt-1 text-xs text-void-400">
            Log actions taken during this incident
          </p>

          <form onSubmit={submitNote} className="mt-4 space-y-3">
            <fieldset disabled={isLocked || busy} className="space-y-3 disabled:opacity-60">
              <label className="block">
                <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
                  Action
                </span>
                <select
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
                >
                  {NOTE_ACTIONS.map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
                  Note
                </span>
                <textarea
                  required
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={4}
                  placeholder="What did the operator observe or do?"
                  className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
                />
              </label>
              <button
                type="submit"
                disabled={busy || isLocked}
                className="btn-smoke disabled:opacity-50"
              >
                Add note
              </button>
            </fieldset>
          </form>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-void-800 px-5 py-4">
          <h2 className="text-sm font-medium text-white">Timeline</h2>
        </div>
        {(incident.updates?.length ?? 0) === 0 ? (
          <p className="px-5 py-8 text-sm text-void-500">No operator notes yet.</p>
        ) : (
          <ul className="divide-y divide-void-900">
            {incident.updates?.map((update) => (
              <li key={update.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-void-400">
                  <span className="rounded-full border border-void-700 px-2 py-0.5 text-void-300">
                    {update.action_taken.replaceAll("_", " ")}
                  </span>
                  <span>{update.logged_by?.name ?? "Operator"}</span>
                  <span>·</span>
                  <span>{formatTimeAgo(update.created_at, now)}</span>
                </div>
                <p className="mt-2 text-sm text-void-200">{update.note}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
