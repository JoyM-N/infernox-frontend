"use client";

import { useAuthStore } from "@/store/authStore";
import { useConnectionStatus } from "@/hooks/useReverb";
import { useIsSuperAdmin } from "@/hooks/usePermissions";

export function SettingsPageClient() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const connectionStatus = useConnectionStatus();
  const isSuperAdmin = useIsSuperAdmin();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div>
        <h1 className="text-xl font-medium text-white">Settings</h1>
        <p className="mt-1 text-sm text-void-400">
          Operator account and console connection
        </p>
      </div>

      <div className="card space-y-4 p-5">
        <h2 className="text-sm font-medium text-white">Account</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wider text-void-500">Name</p>
            <p className="mt-1 text-sm text-white">{user?.name ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-void-500">Email</p>
            <p className="mt-1 text-sm text-white">{user?.email ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-void-500">Role</p>
            <p className="mt-1 text-sm capitalize text-flame-400">
              {user?.role?.replaceAll("_", " ") ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-void-500">
              Admin surfaces
            </p>
            <p className="mt-1 text-sm text-void-300">
              {isSuperAdmin
                ? "Provision, rotate tokens, decommission, lock incidents, register operators"
                : "Operator — monitoring, teleop, and commands"}
            </p>
          </div>
        </div>
      </div>

      <div className="card space-y-3 p-5">
        <h2 className="text-sm font-medium text-white">Realtime</h2>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-void-300">WebSocket status</p>
            <p className="mt-1 text-xs text-void-500">
              Laravel Reverb · private-operations.dashboard
            </p>
          </div>
          <span
            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
              connectionStatus === "connected"
                ? "border-emerald-800 text-emerald-400"
                : connectionStatus === "connecting"
                  ? "border-amber-800 text-amber-400"
                  : "border-void-700 text-void-400"
            }`}
          >
            {connectionStatus}
          </span>
        </div>
      </div>

      {user?.permissions && user.permissions.length > 0 && (
        <div className="card p-5">
          <h2 className="text-sm font-medium text-white">Permissions</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {user.permissions.map((permission) => (
              <span
                key={permission}
                className="rounded-md border border-void-700 bg-void-950 px-2 py-1 font-mono text-[11px] text-void-300"
              >
                {permission}
              </span>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => void logout()}
        className="btn-ghost self-start"
      >
        Sign out
      </button>
    </div>
  );
}
