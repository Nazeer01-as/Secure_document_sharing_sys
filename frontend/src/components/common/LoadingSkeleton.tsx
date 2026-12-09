export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-[#E2E8F0] bg-white">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-6 py-4 animate-pulse">
          <div className="flex items-center gap-3 flex-1">
            <div className="h-8 w-8 rounded-[8px] bg-slate-200" />
            <div className="space-y-1.5 flex-1 max-w-xs">
              <div className="h-3.5 w-3/4 rounded bg-slate-200" />
              <div className="h-2.5 w-1/2 rounded bg-slate-100" />
            </div>
          </div>
          <div className="hidden sm:block h-5 w-20 rounded bg-slate-100" />
          <div className="h-7 w-24 rounded bg-slate-200" />
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 animate-pulse space-y-3"
        >
          <div className="h-3 w-24 rounded bg-slate-200" />
          <div className="h-7 w-14 rounded bg-slate-200" />
          <div className="h-2.5 w-32 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
