"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Flame, Loader2 } from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const isLoading = useAuthStore((s) => s.isLoading);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    const toastId = toast.loading("Signing in…");

    try {
      await login(email, password);
      toast.success("Welcome to INFERNOX", {
        id: toastId,
        description: "Redirecting to the operations dashboard.",
      });
      router.push("/dashboard");
    } catch (err) {
      let message = "Something went wrong. Is the API running on port 8000?";

      if (isAxiosError(err)) {
        message =
          err.response?.data?.message ??
          (err.code === "ERR_NETWORK"
            ? "Cannot reach the API. Is Laravel running on port 8000?"
            : "Login failed. Check your credentials.");
      }

      toast.error("Sign in failed", {
        id: toastId,
        description: message,
      });
    }
  }

  return (
    <div className="relative flex min-h-full flex-1 items-center justify-center overflow-hidden px-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(249,115,22,0.12),_transparent_55%),radial-gradient(ellipse_at_bottom,_rgba(15,15,15,1),_#0a0a0a)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative w-full max-w-md animate-fade-in">
        <div className="mb-10 text-center">
          <div className="mb-4 inline-flex items-center gap-2.5">
            <Flame className="h-8 w-8 text-flame-500" strokeWidth={1.75} />
            <span className="text-3xl font-semibold tracking-[0.18em] text-white">
              INFERNOX
            </span>
          </div>
          <p className="text-sm text-void-400">Operations console</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="card space-y-5 p-8 shadow-[0_0_40px_rgba(249,115,22,0.06)]"
        >
          <div>
            <h1 className="text-lg font-medium text-white">Sign in</h1>
            <p className="mt-1 text-sm text-void-400">
              Authenticate to access the live operations dashboard.
            </p>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-void-400">
                Email
              </span>
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@infernox.com"
                className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-void-600 focus:border-flame-500 focus:ring-1 focus:ring-flame-500"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-void-400">
                Password
              </span>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-void-700 bg-void-950 px-3 py-2.5 pr-11 text-sm text-white outline-none transition placeholder:text-void-600 focus:border-flame-500 focus:ring-1 focus:ring-flame-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-void-400 transition hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="btn-flame flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in…
              </>
            ) : (
              "Sign in"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
