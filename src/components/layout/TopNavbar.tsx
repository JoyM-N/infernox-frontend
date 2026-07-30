"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Flame, LogOut, Menu, X } from "lucide-react";
import { NotificationsBell } from "@/components/layout/NotificationsBell";
import { useConnectionStatus } from "@/hooks/useReverb";
import { getPageTitle, getUserInitials } from "@/lib/navigation";
import { useAuthStore } from "@/store/authStore";

type TopNavbarProps = {
  onMenuClick: () => void;
  mobileOpen: boolean;
};

export function TopNavbar({ onMenuClick, mobileOpen }: TopNavbarProps) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const title = getPageTitle(pathname);
  const initials = getUserInitials(user?.name);
  const connectionStatus = useConnectionStatus();
  const isLive = connectionStatus === "connected";

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-void-800 bg-void-950/80 px-3 backdrop-blur sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-void-400 transition hover:bg-void-900 hover:text-white lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <div className="flex min-w-0 items-center gap-2.5">
          <Flame className="h-5 w-5 shrink-0 text-flame-500" strokeWidth={1.75} />
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="text-sm font-semibold tracking-[0.14em] text-white">
              INFERNOX
            </span>
            <span className="truncate text-sm text-void-400">/ {title}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div
          className="hidden items-center gap-2 rounded-full border border-void-800 bg-void-900/60 px-2.5 py-1 sm:flex"
          title={`Realtime: ${connectionStatus}`}
        >
          <span className="relative flex h-2 w-2">
            {isLive && (
              <span className="absolute inline-flex h-full w-full animate-ping-slow rounded-full bg-emerald-400 opacity-40" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                isLive
                  ? "bg-emerald-400"
                  : connectionStatus === "connecting"
                    ? "bg-amber-400"
                    : "bg-void-500"
              }`}
            />
          </span>
          <span
            className={`text-xs font-medium ${
              isLive
                ? "text-emerald-400"
                : connectionStatus === "connecting"
                  ? "text-amber-400"
                  : "text-void-400"
            }`}
          >
            {isLive
              ? "Live"
              : connectionStatus === "connecting"
                ? "Connecting"
                : "Offline"}
          </span>
        </div>

        <NotificationsBell />

        <button
          type="button"
          onClick={() => void logout()}
          className="btn-ghost inline-flex items-center gap-2"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Sign out</span>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Account menu"
            aria-expanded={menuOpen}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-smoke-700 text-xs font-semibold text-white transition hover:bg-smoke-600"
          >
            {initials}
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-11 z-50 w-56 overflow-hidden rounded-xl border border-void-700 bg-void-900 shadow-xl animate-fade-in">
              <div className="border-b border-void-800 px-3 py-3">
                <p className="truncate text-sm font-medium text-white">
                  {user?.name ?? "Operator"}
                </p>
                <p className="truncate text-xs text-void-400">{user?.email}</p>
                {user?.role && (
                  <p className="mt-1 text-[11px] uppercase tracking-wider text-flame-400">
                    {user.role.replaceAll("_", " ")}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  void logout();
                }}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-void-300 transition hover:bg-void-800 hover:text-white sm:hidden"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
