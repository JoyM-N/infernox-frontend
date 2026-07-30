"use client";

import { FormEvent, useState } from "react";
import { Copy, X } from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { provisionRobot } from "@/lib/robots";
import { useOperationsStore } from "@/store/operationsStore";
import type { Robot } from "@/types/operations";

type ProvisionRobotModalProps = {
  open: boolean;
  onClose: () => void;
  onProvisioned: (robot: Robot) => void;
};

export function ProvisionRobotModal({
  open,
  onClose,
  onProvisioned,
}: ProvisionRobotModalProps) {
  const hydrate = useOperationsStore((s) => s.hydrate);
  const [serial, setSerial] = useState("");
  const [name, setName] = useState("");
  const [model, setModel] = useState("INFERNOX-MK1");
  const [busy, setBusy] = useState(false);
  const [issuedToken, setIssuedToken] = useState<string | null>(null);
  const [createdRobot, setCreatedRobot] = useState<Robot | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const toastId = toast.loading("Provisioning robot…");
    try {
      const robot = await provisionRobot({
        serial_number: serial.trim().toUpperCase(),
        name: name.trim(),
        model: model.trim(),
      });
      setCreatedRobot(robot);
      setIssuedToken(robot.api_token ?? null);
      onProvisioned(robot);
      await hydrate();
      toast.success("Robot provisioned", { id: toastId });
    } catch (error) {
      toast.error("Provisioning failed", {
        id: toastId,
        description: isAxiosError(error)
          ? error.response?.data?.message ??
            error.response?.data?.errors?.serial_number?.[0]
          : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  function copyToken() {
    if (!issuedToken) return;
    void navigator.clipboard.writeText(issuedToken);
    toast.success("API token copied");
  }

  function closeAll() {
    setSerial("");
    setName("");
    setModel("INFERNOX-MK1");
    setIssuedToken(null);
    setCreatedRobot(null);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
      <div className="card w-full max-w-md animate-fade-in p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium text-white">
              {issuedToken ? "Save API token" : "Provision robot"}
            </h2>
            <p className="mt-1 text-sm text-void-400">
              {issuedToken
                ? "This token is shown once. Store it securely for the simulator or unit."
                : "Create a new unit. Serial must be uppercase letters, numbers, and hyphens."}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAll}
            className="rounded-lg p-1.5 text-void-400 transition hover:bg-void-800 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {issuedToken && createdRobot ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-flame-800/50 bg-flame-950/30 p-3">
              <p className="text-xs text-void-400">Serial</p>
              <p className="font-mono text-sm text-white">
                {createdRobot.serial_number}
              </p>
            </div>
            <div className="rounded-lg border border-void-700 bg-void-950 p-3">
              <p className="mb-2 text-xs text-void-400">API token</p>
              <p className="break-all font-mono text-xs text-flame-300">
                {issuedToken}
              </p>
              <button
                type="button"
                onClick={copyToken}
                className="btn-ghost mt-3 inline-flex items-center gap-2"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy token
              </button>
            </div>
            <button type="button" onClick={closeAll} className="btn-flame w-full">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-void-400">
                Serial number
              </span>
              <input
                required
                value={serial}
                onChange={(e) => setSerial(e.target.value.toUpperCase())}
                placeholder="INFERNOX-004"
                className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2.5 font-mono text-sm text-white outline-none focus:border-flame-500"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-void-400">
                Name
              </span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Unit Delta"
                className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2.5 text-sm text-white outline-none focus:border-flame-500"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-void-400">
                Model
              </span>
              <input
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2.5 text-sm text-white outline-none focus:border-flame-500"
              />
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={closeAll}
                className="btn-ghost flex-1"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="btn-flame flex-1 disabled:opacity-50"
              >
                {busy ? "Provisioning…" : "Provision"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
