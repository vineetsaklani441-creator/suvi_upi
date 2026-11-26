import { CheckSquare, Square } from 'lucide-react';
import { RiskTier, SafetyChecklistItem } from '../../types/upi';

interface SafetyChecklistProps {
  items: SafetyChecklistItem[];
  checkedIds: string[];
  onToggle: (id: string) => void;
  tier: RiskTier;
}

export function SafetyChecklist({
  items,
  checkedIds,
  onToggle,
  tier,
}: SafetyChecklistProps) {
  const completed = checkedIds.length;
  const total = items.length;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            Pre-Payment Verification Checklist
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {tier === 'high'
              ? 'Checklists help you spot red flags—do not proceed if any warning remains unresolved.'
              : 'Review these key safety checks before authorizing any UPI transfer.'}
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
          {completed}/{total} checked
        </span>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {items.map((item) => {
          const isChecked = checkedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onToggle(item.id)}
              className="w-full text-left px-5 py-3.5 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
            >
              {isChecked ? (
                <CheckSquare
                  className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : (
                <Square
                  className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0 flex-1">
                <div
                  className={`text-sm font-medium ${
                    isChecked
                      ? 'text-slate-500 dark:text-slate-400 line-through'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {item.label}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
