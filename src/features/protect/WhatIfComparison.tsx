import { ArrowRight, Info, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RiskIndicator } from '../../components/ui/RiskIndicator';
import { simulateWhatIfRisk } from '../../services/riskEngine';
import {
  AssessmentResult,
  PaymentCheckInput,
  PersonalSafetyProfile,
  WhatIfAssumptions,
} from '../../types/upi';

interface WhatIfComparisonProps {
  baseInput: PaymentCheckInput;
  baseResult: AssessmentResult;
  personalProfile?: PersonalSafetyProfile;
  showNumericScore: boolean;
}

const DEFAULT_ASSUMPTIONS: WhatIfAssumptions = {
  receiverVerified: false,
  typicalAmount: false,
  urgencyRemoved: false,
  noScamContext: false,
  normalFrequency: false,
};

export function WhatIfComparison({
  baseInput,
  baseResult,
  personalProfile,
  showNumericScore,
}: WhatIfComparisonProps) {
  const [assumptions, setAssumptions] = useState<WhatIfAssumptions>(DEFAULT_ASSUMPTIONS);

  const { simulatedResult, changedFactors } = useMemo(
    () => simulateWhatIfRisk(baseInput, assumptions, personalProfile),
    [baseInput, assumptions, personalProfile]
  );

  const toggle = (key: keyof WhatIfAssumptions) => {
    setAssumptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const anyActive = Object.values(assumptions).some(Boolean);

  return (
    <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            What-If Risk Simulator (Hypothetical)
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Explore how changing individual assumptions affects this simulated assessment.
          </p>
        </div>

        {anyActive && (
          <button
            type="button"
            onClick={() => setAssumptions(DEFAULT_ASSUMPTIONS)}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Assumption Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {(
          [
            { key: 'receiverVerified', label: 'Receiver independently verified' },
            { key: 'typicalAmount', label: 'Amount within typical range' },
            { key: 'urgencyRemoved', label: 'Urgency & late-night removed' },
            { key: 'noScamContext', label: 'No refund / KYC / collect lure' },
            { key: 'normalFrequency', label: 'No repeated recent payments' },
          ] as { key: keyof WhatIfAssumptions; label: string }[]
        ).map((item) => {
          const active = assumptions[item.key];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => toggle(item.key)}
              className={`px-3.5 py-2.5 rounded-lg border text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                active
                  ? 'bg-teal-50 border-teal-300 text-teal-900 dark:bg-teal-950/60 dark:border-teal-700 dark:text-teal-200'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'
              }`}
            >
              <span>{item.label}</span>
              <span className="font-mono text-[11px]">{active ? 'ON' : 'OFF'}</span>
            </button>
          );
        })}
      </div>

      {/* Side-by-Side Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
        <div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Current scenario
          </div>
          <div className="mt-1">
            <RiskIndicator
              tier={baseResult.tier}
              label={baseResult.statusLabel}
              simulatedScore={baseResult.simulatedScore}
              showScore={showNumericScore}
            />
          </div>
        </div>

        <div className="flex items-center sm:justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <ArrowRight className="w-4 h-4 hidden sm:block" aria-hidden="true" />
          <span className="font-mono tabular-nums">
            {simulatedResult.simulatedScore - baseResult.simulatedScore === 0
              ? 'No delta'
              : `${simulatedResult.simulatedScore - baseResult.simulatedScore} pts`}
          </span>
        </div>

        <div>
          <div className="text-[11px] text-teal-700 dark:text-teal-400 font-medium">
            Hypothetical scenario
          </div>
          <div className="mt-1">
            <RiskIndicator
              tier={simulatedResult.tier}
              label={simulatedResult.statusLabel}
              simulatedScore={simulatedResult.simulatedScore}
              showScore={showNumericScore}
            />
          </div>
        </div>
      </div>

      {changedFactors.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Factors changed in this hypothetical simulation:
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
            {changedFactors.map((cf) => (
              <div
                key={cf.label}
                className="px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
              >
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {cf.label}
                </span>
                <span className="text-slate-600 dark:text-slate-400">
                  {cf.before} → <strong className="text-teal-700 dark:text-teal-400">{cf.after}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-lg px-3.5 py-2.5">
        <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Hypothetical only: lowering a simulated score does not make a real payment safe, and never implies you should proceed with a suspicious request.
        </span>
      </div>
    </div>
  );
}
