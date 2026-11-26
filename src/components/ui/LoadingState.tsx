interface LoadingStateProps {
  rows?: number;
  label?: string;
}

export function LoadingState({
  rows = 3,
  label = 'Loading content...',
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl divide-y divide-[#EFECE6] dark:divide-slate-800/80 overflow-hidden"
    >
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse"
        >
          <div className="space-y-2 flex-1 max-w-md">
            <div className="h-3.5 bg-zinc-200 dark:bg-slate-800 rounded w-2/3" />
            <div className="h-3 bg-zinc-100 dark:bg-slate-800/70 rounded w-1/2" />
          </div>
          <div className="space-y-2 text-right shrink-0">
            <div className="h-4 bg-zinc-200 dark:bg-slate-800 rounded w-16 ml-auto" />
            <div className="h-3 bg-zinc-100 dark:bg-slate-800/70 rounded w-12 ml-auto" />
          </div>
        </div>
      ))}
    </div>
  );
}
