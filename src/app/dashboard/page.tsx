"use client";

import { StatCards } from "@/components/dashboard/StatCards";
import { LiveMap } from "@/components/dashboard/LiveMap";
import { TelemetryPanel } from "@/components/dashboard/TelemetryPanel";
import { IncidentAlertBanner } from "@/components/dashboard/IncidentAlertBanner";
import { SkeletonCards } from "@/components/ui/LoadingState";
import { useOperationsStore } from "@/store/operationsStore";

export default function DashboardPage() {
  const isHydrating = useOperationsStore((s) => s.isHydrating);
  const hydrateError = useOperationsStore((s) => s.hydrateError);
  const robots = useOperationsStore((s) => s.robots);

  const showSkeleton = isHydrating && robots.length === 0;

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-4 pb-6">
      {hydrateError && (
        <div className="animate-slide-up rounded-xl border border-red-900/60 bg-red-950/30 px-4 py-3 text-sm text-red-300">
          {hydrateError}
        </div>
      )}

      {showSkeleton ? (
        <>
          <SkeletonCards />
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
            <div className="card min-h-[360px] animate-pulse xl:col-span-3" />
            <div className="card min-h-[360px] animate-pulse xl:col-span-2" />
          </div>
        </>
      ) : (
        <>
          <StatCards />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
            <div className="min-h-[360px] xl:col-span-3">
              <LiveMap />
            </div>
            <div className="min-h-[360px] xl:col-span-2">
              <TelemetryPanel />
            </div>
          </div>

          <IncidentAlertBanner />
        </>
      )}
    </div>
  );
}
