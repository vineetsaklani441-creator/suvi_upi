import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { RiskTier } from '../../types/upi';

interface RiskIndicatorProps {
  tier: RiskTier;
  label?: string;
  simulatedScore?: number;
  showScore?: boolean;
  size?: 'sm' | 'md';
}

export function getRiskPalette(tier: RiskTier) {
  switch (tier) {
    case 'low':
      return {
        text: 'text-emerald-700 dark:text-emerald-400',
        surface: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800/60',
        bar: 'bg-emerald-600 dark:bg-emerald-500',
      };
    case 'moderate':
      return {
        text: 'text-amber-700 dark:text-amber-400',
        surface: 'bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800/60',
        bar: 'bg-amber-600 dark:bg-amber-500',
      };
    case 'high':
      return {
        text: 'text-red-700 dark:text-red-400',
        surface: 'bg-red-50 border-red-200 dark:bg-red-950/40 dark:border-red-800/60',
        bar: 'bg-red-600 dark:bg-red-500',
      };
  }
}

export function RiskIndicator({
  tier,
  label,
  simulatedScore,
  showScore = false,
  size = 'sm',
}: RiskIndicatorProps) {
  const palette = getRiskPalette(tier);
  const Icon =
    tier === 'low' ? CheckCircle2 : tier === 'moderate' ? AlertTriangle : ShieldAlert;

  const defaultLabel =
    tier === 'low'
      ? 'Low Risk Signals'
      : tier === 'moderate'
        ? 'Moderate Risk Signals'
        : 'High Risk Signals';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap shrink-0 ${
        size === 'md' ? 'text-sm' : 'text-xs'
      } ${palette.text}`}
    >
      <Icon
        className={size === 'md' ? 'w-4 h-4 shrink-0' : 'w-3.5 h-3.5 shrink-0'}
        aria-hidden="true"
      />
      <span>{label || defaultLabel}</span>
      {showScore && typeof simulatedScore === 'number' && (
        <span className="font-mono font-normal text-slate-500 dark:text-slate-400 tabular-nums">
          ({simulatedScore}/100)
        </span>
      )}
    </span>
  );
}
