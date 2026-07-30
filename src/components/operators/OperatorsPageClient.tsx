"use client";

import { FormEvent, useState } from "react";
import { toast } from "sonner";
import { useIsSuperAdmin } from "@/hooks/usePermissions";
import {
  registerErrorMessage,
  registerUser,
  type RegisteredUser,
} from "@/lib/users";

export function OperatorsPageClient() {
  const isSuperAdmin = useIsSuperAdmin();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [role, setRole] = useState<"operator" | "viewer">("operator");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<RegisteredUser[]>([]);

  if (!isSuperAdmin) {
    return (
      <div className="card mx-auto max-w-lg p-8">
        <p className="text-white">Super admin only</p>
        <p className="mt-2 text-sm text-void-400">
          Operator accounts can only be managed by a super admin.
        </p>
      </div>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const toastId = toast.loading("Creating account…");
    try {
      const user = await registerUser({
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
        role,
      });
      setCreated((prev) => [user, ...prev]);
      setName("");
      setEmail("");
      setPassword("");
      setPasswordConfirmation("");
      setRole("operator");
      toast.success("Operator created", { id: toastId });
    } catch (error) {
      toast.error("Create failed", {
        id: toastId,
        description: registerErrorMessage(error),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div>
        <h1 className="text-xl font-medium text-white">Operators</h1>
        <p className="mt-1 text-sm text-void-400">
          Register operator and viewer accounts for the dashboard
        </p>
      </div>

      <form onSubmit={onSubmit} className="card space-y-4 p-5">
        <h2 className="text-sm font-medium text-white">Create account</h2>

        <label className="block">
          <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
            Name
          </span>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
            Email
          </span>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
            Role
          </span>
          <select
            value={role}
            onChange={(e) =>
              setRole(e.target.value as "operator" | "viewer")
            }
            className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
          >
            <option value="operator">Operator</option>
            <option value="viewer">Viewer</option>
          </select>
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
              Password
            </span>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs uppercase tracking-wider text-void-400">
              Confirm password
            </span>
            <input
              required
              type="password"
              minLength={8}
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2 text-sm text-white outline-none focus:border-flame-500"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="btn-flame disabled:opacity-50"
        >
          Create account
        </button>
      </form>

      {created.length > 0 && (
        <div className="card overflow-hidden">
          <div className="border-b border-void-800 px-5 py-4">
            <h2 className="text-sm font-medium text-white">
              Created this session
            </h2>
            <p className="mt-1 text-xs text-void-400">
              The API does not yet expose a full operator directory — new
              accounts from this session are listed here.
            </p>
          </div>
          <ul className="divide-y divide-void-900">
            {created.map((user) => (
              <li key={user.id} className="px-5 py-3">
                <p className="text-sm text-white">{user.name}</p>
                <p className="text-xs text-void-400">
                  {user.email} · {user.role.replaceAll("_", " ")}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
