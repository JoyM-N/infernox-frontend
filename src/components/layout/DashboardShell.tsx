"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { PageTransition } from "@/components/layout/PageTransition";
import { useLiveAlerts } from "@/hooks/useLiveAlerts";
import { useOperationsLive } from "@/hooks/useReverb";
import { useAuthStore } from "@/store/authStore";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const [mobileOpen, setMobileOpen] = useState(false);
  const liveEnabled = Boolean(token);

  useEffect(() => {
    if (token && !user) {
      void fetchMe();
    }
  }, [token, user, fetchMe]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useOperationsLive(liveEnabled);
  useLiveAlerts(liveEnabled);

  return (
    <div className="flex min-h-full flex-1 bg-void-950">
      <Sidebar mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar
          mobileOpen={mobileOpen}
          onMenuClick={() => setMobileOpen((v) => !v)}
        />
        <main className="flex-1 overflow-auto p-4 sm:p-6">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
