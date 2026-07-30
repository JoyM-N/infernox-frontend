"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Copy, KeyRound, Trash2 } from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import {
  useIncidents,
  useRobotChannel,
  useTelemetry,
} from "@/hooks/useReverb";
import { useIsSuperAdmin } from "@/hooks/usePermissions";
import { clampPercent, formatCoord, formatTimeAgo } from "@/lib/format";
import {
  decommissionRobot,
  fetchRobot,
  rotateRobotToken,
  updateRobot,
} from "@/lib/robots";
import { BatteryBadge, RobotStatusBadge } from "@/components/robots/RobotBadges";
import { RobotCommandPanel } from "@/components/robots/RobotCommandPanel";
import { CommandHistory } from "@/components/robots/CommandHistory";
import { GENERAL_COMMAND_TYPES } from "@/lib/commands";
import { useOperationsStore } from "@/store/operationsStore";
import type { Robot } from "@/types/operations";

export function RobotDetailPageClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const robotId = params.id;
  const isSuperAdmin = useIsSuperAdmin();

  const storeRobot = useOperationsStore((s) =>
    s.robots.find((r) => r.id === robotId)
  );
  const setSelectedRobotId = useOperationsStore((s) => s.setSelectedRobotId);
  const hydrate = useOperationsStore((s) => s.hydrate);
  const telemetry = useTelemetry(robotId);
  const incidents = useIncidents({ activeOnly: true });
  const incident = incidents.find((i) => i.robot_id === robotId) ?? null;

  const [robot, setRobot] = useState<Robot | null>(storeRobot ?? null);
  const [loading, setLoading] = useState(!storeRobot);
  const [name, setName] = useState("");
  const [model, setModel] = useState("");
  const [saving, setSaving] = useState(false);
  const [rotatedToken, setRotatedToken] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useRobotChannel(robotId || null);

  useEffect(() => {
    if (!robotId) return;
    setSelectedRobotId(robotId);
  }, [robotId, setSelectedRobotId]);

  useEffect(() => {
    if (storeRobot) {
      setRobot(storeRobot);
      setName(storeRobot.name);
      setModel(storeRobot.model ?? "");
      setLoading(false);
    }
  }, [storeRobot]);

  useEffect(() => {
    if (!robotId) return;
    let cancelled = false;
    setLoading(true);
    void fetchRobot(robotId)
      .then((data) => {
        if (cancelled) return;
        setRobot(data);
        setName(data.name);
        setModel(data.model ?? "");
      })
      .catch(() => {
        if (!cancelled) setRobot(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [robotId]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  async function saveDetails() {
    if (!robot) return;
    setSaving(true);
    const toastId = toast.loading("Saving…");
    try {
      const updated = await updateRobot(robot.id, {
        name: name.trim(),
        model: model.trim(),
      });
      setRobot(updated);
      await hydrate();
      toast.success("Robot updated", { id: toastId });
    } catch (error) {
      toast.error("Update failed", {
        id: toastId,
        description: isAxiosError(error)
          ? error.response?.data?.message
          : undefined,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleRotateToken() {
    if (!robot) return;
    if (!window.confirm("Rotate this robot API token? The old token stops working immediately.")) {
      return;
    }
    const toastId = toast.loading("Rotating token…");
    try {
      const token = await rotateRobotToken(robot.id);
      setRotatedToken(token);
      toast.success("Token rotated — copy it now", { id: toastId });
    } catch (error) {
      toast.error("Token rotation failed", {
        id: toastId,
        description: isAxiosError(error)
          ? error.response?.data?.message
          : undefined,
      });
    }
  }

  async function handleDecommission() {
    if (!robot) return;
    if (
      !window.confirm(
        `Decommission ${robot.serial_number}? This cannot be undone from the console.`
      )
    ) {
      return;
    }
    const toastId = toast.loading("Decommissioning…");
    try {
      await decommissionRobot(robot.id);
      await hydrate();
      toast.success("Robot decommissioned", { id: toastId });
      router.push("/dashboard/robots");
    } catch (error) {
      toast.error("Decommission failed", {
        id: toastId,
        description: isAxiosError(error)
          ? error.response?.data?.message
          : undefined,
      });
    }
  }

  if (!robotId) {
    return <p className="text-sm text-red-400">Invalid robot id.</p>;
  }

  if (loading && !robot) {
    return <p className="text-sm text-void-500">Loading robot…</p>;
  }

  if (!robot) {
    return (
      <div className="card p-8">
        <p className="text-white">Robot not found</p>
        <Link
          href="/dashboard/robots"
          className="mt-3 inline-block text-sm text-flame-400"
        >
          Back to robots
        </Link>
      </div>
    );
  }

  const location = telemetry?.location ?? robot.location;
  const battery = telemetry?.battery_level ?? robot.battery_level;
  const temp = telemetry?.temperature;
  const smoke = telemetry?.smoke_level;

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/dashboard/robots"
            className="mb-3 inline-flex items-center gap-1.5 text-xs text-void-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Robots
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-medium text-white">
              {robot.serial_number}
            </h1>
            <RobotStatusBadge robot={robot} />
          </div>
          <p className="mt-1 text-sm text-void-400">{robot.name}</p>
        </div>

        {isSuperAdmin && (
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/manual-control" className="btn-ghost">
              Manual control
            </Link>
            <button
              type="button"
              onClick={() => void handleRotateToken()}
              className="btn-ghost inline-flex items-center gap-2"
            >
              <KeyRound className="h-4 w-4" />
              Rotate token
            </button>
            <button
              type="button"
              onClick={() => void handleDecommission()}
              className="inline-flex items-center gap-2 rounded-lg border border-red-900/60 px-3 py-2 text-sm text-red-400 transition hover:bg-red-950/40"
            >
              <Trash2 className="h-4 w-4" />
              Decommission
            </button>
          </div>
        )}
        {!isSuperAdmin && (
          <Link href="/dashboard/manual-control" className="btn-ghost">
            Manual control
          </Link>
        )}
      </div>

      {rotatedToken && (
        <div className="rounded-xl border border-flame-800/50 bg-flame-950/30 p-4">
          <p className="text-sm font-medium text-flame-300">
            New API token — copy and store now
          </p>
          <p className="mt-2 break-all font-mono text-xs text-white">
            {rotatedToken}
          </p>
          <button
            type="button"
            className="btn-ghost mt-3 inline-flex items-center gap-2"
            onClick={() => {
              void navigator.clipboard.writeText(rotatedToken);
              toast.success("Token copied");
            }}
          >
            <Copy className="h-3.5 w-3.5" />
            Copy token
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-void-400">
            Battery
          </p>
          <p className="mt-2 text-2xl font-semibold text-white">
            <BatteryBadge level={battery} />
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-void-400">
            Temperature
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-flame-400">
            {temp == null ? "—" : `${temp.toFixed(1)}°C`}
          </p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-void-800">
            <div
              className="h-full bg-flame-500"
              style={{ width: `${clampPercent(((temp ?? 0) / 300) * 100)}%` }}
            />
          </div>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-void-400">
            Smoke
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-smoke-400">
            {smoke == null ? "—" : `${smoke} ppm`}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-void-400">
            Last seen
          </p>
          <p className="mt-2 text-sm text-white">
            {formatTimeAgo(telemetry?.recorded_at ?? robot.last_seen_at, now)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-void-500">
            {formatCoord(location?.lat)}, {formatCoord(location?.lng)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <RobotCommandPanel robot={robot} incident={incident} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-medium text-white">Unit details</h2>
          <p className="mt-1 text-xs text-void-400">
            Update display name and model
          </p>
          <div className="mt-4 space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
                Name
              </span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
                Model
              </span>
              <input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
              />
            </label>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveDetails()}
              className="btn-flame disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>

          {incident && (
            <div className="mt-5 rounded-lg border border-red-900/50 bg-red-950/20 p-3">
              <p className="text-xs font-medium text-red-300">Active incident</p>
              <p className="mt-1 text-sm text-void-300">
                {incident.severity.label} · {incident.status.label}
              </p>
              <Link
                href={`/dashboard/incidents/${incident.id}`}
                className="mt-2 inline-block text-xs text-flame-400"
              >
                Open incident
              </Link>
            </div>
          )}
        </div>

        <CommandHistory
          robotId={robot.id}
          title="General command history"
          description="Mission commands for this unit. Teleop history lives under Manual control."
          filterTypes={GENERAL_COMMAND_TYPES}
        />
      </div>
    </div>
  );
}
