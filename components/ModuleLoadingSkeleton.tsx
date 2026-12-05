'use client';

interface ModuleLoadingSkeletonProps {
  rows?: number;
}

export function ModuleLoadingSkeleton({ rows = 4 }: ModuleLoadingSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Memuat modul"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5 animate-pulse"
    >
      <div className="space-y-2 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="h-3 w-36 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-6 w-64 rounded bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-28 rounded-lg bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-28 rounded-lg bg-slate-100 dark:bg-slate-800/70" />
      </div>
      <div className="space-y-3 pt-1">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="h-10 rounded-lg bg-slate-100 dark:bg-slate-800/60" />
        ))}
      </div>
    </div>
  );
}
