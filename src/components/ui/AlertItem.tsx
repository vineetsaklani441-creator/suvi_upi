import { AlertTriangle, ChevronRight, Info, ShieldAlert } from 'lucide-react';

export interface SafetyAlert {
  id: string;
  severity: 'high' | 'moderate' | 'info';
  title: string;
  summary: string;
  actionLabel: string;
  onAction: () => void;
}

interface AlertItemProps {
  alert: SafetyAlert;
}

export function AlertItem({ alert }: AlertItemProps) {
  const Icon =
    alert.severity === 'high'
      ? ShieldAlert
      : alert.severity === 'moderate'
        ? AlertTriangle
        : Info;

  const tone =
    alert.severity === 'high'
      ? 'text-red-700 dark:text-red-400'
      : alert.severity === 'moderate'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-teal-700 dark:text-teal-400';

  const severityLabel =
    alert.severity === 'high'
      ? 'High attention'
      : alert.severity === 'moderate'
        ? 'Needs review'
        : 'Status note';

  return (
    <button
      type="button"
      onClick={alert.onAction}
      className="w-full text-left px-4 sm:px-5 py-3.5 hover:bg-[#FAF9F6] dark:hover:bg-slate-800/40 transition-colors flex items-center justify-between gap-4 min-h-[56px]"
    >
      <div className="flex items-start gap-3 min-w-0">
        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${tone}`} aria-hidden="true" />
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className={`text-xs font-semibold ${tone}`}>{severityLabel}</span>
            <span className="text-zinc-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <span className="text-sm font-semibold text-zinc-900 dark:text-slate-100 truncate">
              {alert.title}
            </span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-slate-400 leading-snug line-clamp-2">
            {alert.summary}
          </p>
        </div>
      </div>

      <div className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400 whitespace-nowrap shrink-0">
        <span>{alert.actionLabel}</span>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
      </div>
    </button>
  );
}
