"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { formatTimeAgo } from "@/lib/format";
import { useIncidents } from "@/hooks/useReverb";
import { useNotificationStore } from "@/store/notificationStore";

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const items = useNotificationStore((s) => s.items);
  const markAllRead = useNotificationStore((s) => s.markAllRead);
  const markRead = useNotificationStore((s) => s.markRead);
  const clear = useNotificationStore((s) => s.clear);
  const activeIncidents = useIncidents({ activeOnly: true });
  const [now, setNow] = useState(() => Date.now());

  const unread = items.filter((item) => !item.read).length;
  const badgeCount = unread > 0 ? unread : activeIncidents.length;

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (!panelRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          if (!open) markAllRead();
        }}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-void-400 transition hover:bg-void-900 hover:text-white"
      >
        <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
        {badgeCount > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {badgeCount > 9 ? "9+" : badgeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-void-700 bg-void-900 shadow-xl animate-fade-in">
          <div className="flex items-center justify-between border-b border-void-800 px-3 py-2.5">
            <p className="text-sm font-medium text-white">Notifications</p>
            <button
              type="button"
              onClick={() => clear()}
              className="text-xs text-void-400 transition hover:text-white"
            >
              Clear
            </button>
          </div>

          {activeIncidents.length > 0 && (
            <div className="border-b border-void-800 px-3 py-2">
              <p className="mb-2 text-[11px] uppercase tracking-wider text-void-500">
                Active incidents
              </p>
              <div className="space-y-1">
                {activeIncidents.slice(0, 4).map((incident) => (
                  <Link
                    key={incident.id}
                    href={`/dashboard/incidents/${incident.id}`}
                    onClick={() => setOpen(false)}
                    className="block rounded-lg px-2 py-2 transition hover:bg-void-800"
                  >
                    <p className="text-sm text-red-300">
                      {incident.robot?.serial_number ??
                        `Robot #${incident.robot_id}`}
                    </p>
                    <p className="text-xs text-void-400">
                      {incident.severity.label} · {incident.status.label}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="max-h-72 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-void-500">
                No notifications yet.
              </p>
            ) : (
              items.map((item) => (
                <Link
                  key={item.id}
                  href={item.href ?? "/dashboard"}
                  onClick={() => {
                    markRead(item.id);
                    setOpen(false);
                  }}
                  className="block border-b border-void-900 px-3 py-3 transition last:border-0 hover:bg-void-800"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-white">{item.title}</p>
                    {!item.read && (
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-flame-500" />
                    )}
                  </div>
                  {item.description && (
                    <p className="mt-1 text-xs text-void-400">
                      {item.description}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-void-500">
                    {formatTimeAgo(item.createdAt, now)}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
