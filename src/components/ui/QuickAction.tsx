import { ArrowRight, LucideIcon } from 'lucide-react';

interface QuickActionProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onClick: () => void;
  emphasized?: boolean;
}

export function QuickAction({
  icon: Icon,
  title,
  description,
  onClick,
  emphasized = false,
}: QuickActionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-xl p-4 sm:p-5 border transition-colors flex flex-col justify-between gap-3 min-h-[112px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
        emphasized
          ? 'bg-teal-950 text-white border-teal-900 hover:bg-teal-900 dark:bg-teal-950/70 dark:border-teal-800'
          : 'bg-white dark:bg-[#131822] border-[#E7E5E0] dark:border-slate-800 hover:border-teal-600/60 dark:hover:border-teal-500/60'
      }`}
    >
      <div className="space-y-1.5">
        <div
          className={`flex items-center justify-between gap-2 ${
            emphasized
              ? 'text-teal-300'
              : 'text-teal-700 dark:text-teal-400'
          }`}
        >
          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <ArrowRight className="w-3.5 h-3.5 opacity-70 shrink-0" aria-hidden="true" />
        </div>
        <div
          className={`font-display text-sm font-bold ${
            emphasized ? 'text-white' : 'text-zinc-900 dark:text-slate-100'
          }`}
        >
          {title}
        </div>
        <p
          className={`text-xs leading-snug ${
            emphasized
              ? 'text-teal-100/85'
              : 'text-zinc-600 dark:text-slate-400'
          }`}
        >
          {description}
        </p>
      </div>
    </button>
  );
}
