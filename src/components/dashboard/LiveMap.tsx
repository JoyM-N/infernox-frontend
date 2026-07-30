"use client";

import dynamic from "next/dynamic";

const LiveMapInner = dynamic(
  () =>
    import("@/components/dashboard/LiveMapInner").then((m) => m.LiveMapInner),
  {
    ssr: false,
    loading: () => (
      <div className="card flex min-h-[320px] items-center justify-center">
        <p className="text-sm text-void-400">Loading map…</p>
      </div>
    ),
  }
);

export function LiveMap() {
  return <LiveMapInner />;
}
