export function LoadingState({
  label = "Loading…",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={`flex min-h-[40vh] flex-col items-center justify-center gap-3 ${className}`}
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-void-700 border-t-flame-500" />
      <p className="text-sm text-void-400">{label}</p>
    </div>
  );
}

export function SkeletonCards({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card animate-pulse p-5">
          <div className="h-3 w-24 rounded bg-void-800" />
          <div className="mt-4 h-8 w-16 rounded bg-void-800" />
          <div className="mt-3 h-3 w-20 rounded bg-void-800" />
        </div>
      ))}
    </div>
  );
}
