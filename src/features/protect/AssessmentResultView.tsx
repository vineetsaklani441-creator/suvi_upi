import {
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  LifeBuoy,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { getRiskPalette, RiskIndicator } from '../../components/ui/RiskIndicator';
import { SafetyChecklist } from '../../components/ui/SafetyChecklist';
import { formatINR } from '../../services/riskEngine';
import {
  AssessmentResult,
  PaymentCheckInput,
  PersonalSafetyProfile,
} from '../../types/upi';
import { WhatIfComparison } from './WhatIfComparison';

interface AssessmentResultViewProps {
  result: AssessmentResult;
  amount: number | null;
  receiverId: string;
  paymentInput?: PaymentCheckInput;
  personalProfile?: PersonalSafetyProfile;
  showNumericScore: boolean;
  onSaveToActivity: () => void;
  isSaved: boolean;
  onStartAgain: () => void;
  onOpenEmergencyHelp: () => void;
}

export function AssessmentResultView({
  result,
  amount,
  receiverId,
  paymentInput,
  personalProfile,
  showNumericScore,
  onSaveToActivity,
  isSaved,
  onStartAgain,
  onOpenEmergencyHelp,
}: AssessmentResultViewProps) {
  const [showDetailed, setShowDetailed] = useState(false);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  const palette = getRiskPalette(result.tier);

  const toggleChecklist = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6" aria-live="polite">
      {/* Primary Verdict Summary */}
      <div className={`rounded-xl border p-5 sm:p-6 ${palette.surface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RiskIndicator
            tier={result.tier}
            label={result.statusLabel}
            simulatedScore={result.simulatedScore}
            showScore={showNumericScore}
            size="md"
          />
          <span className="text-xs text-slate-600 dark:text-slate-400">
            Simulated heuristic assessment · Confidence: {result.confidenceLevel}
          </span>
        </div>

        <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-3">
          {result.primaryMessage}
        </h2>
        <p className="text-sm text-slate-700 dark:text-slate-300 mt-1.5 leading-relaxed max-w-2xl">
          {result.secondaryMessage}
        </p>

        {(amount || receiverId) && (
          <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-800/70 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
            {amount !== null && amount > 0 && (
              <span>
                Amount:{' '}
                <strong className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatINR(amount)}
                </strong>
              </span>
            )}
            {receiverId && (
              <span>
                Receiver:{' '}
                <strong className="font-mono text-slate-900 dark:text-slate-100">
                  {receiverId}
                </strong>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Detected Scam Patterns (ShieldSense or Payment Context) */}
      {result.detectedScamPatterns.length > 0 && (
        <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-zinc-500 dark:text-slate-400">
            Possible Scam Patterns Identified
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-zinc-900 dark:text-slate-100">
            {result.detectedScamPatterns.map((pattern, idx) => (
              <span key={pattern} className="inline-flex items-center gap-3">
                <span>{pattern}</span>
                {idx < result.detectedScamPatterns.length - 1 && (
                  <span className="text-zinc-300 dark:text-slate-700" aria-hidden="true">
                    ·
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Actions & What to Avoid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5">
          <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-slate-100 mb-3">
            Recommended Next Steps
          </h3>
          <ul className="space-y-2.5">
            {result.recommendedActions.map((action, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-slate-300 leading-snug"
              >
                <ShieldCheck
                  className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{action}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5">
          <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-slate-100 mb-3">
            What You Should Avoid
          </h3>
          <ul className="space-y-2.5">
            {result.thingsToAvoid.map((avoid, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-slate-300 leading-snug"
              >
                <XCircle
                  className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{avoid}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Why This Assessment Was Generated */}
      <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E7E5E0] dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-zinc-900 dark:text-slate-100">
            Why this assessment was generated
          </h3>
          <p className="text-xs text-zinc-600 dark:text-slate-400 mt-0.5">
            Plain-language breakdown of the warning signals found in your inputs.
          </p>
        </div>

        {result.factors.length === 0 ? (
          <div className="p-5 text-sm text-slate-600 dark:text-slate-400">
            No risk factors were triggered by the details you provided. Still confirm the recipient name and amount inside your UPI app before entering your PIN.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {result.factors.map((factor) => (
              <div key={factor.id} className="p-5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {factor.indicator}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      factor.importance === 'High'
                        ? 'text-red-700 dark:text-red-400'
                        : factor.importance === 'Moderate'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {factor.importance} importance
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {factor.explanation}
                </p>
                <div className="text-xs text-teal-800 dark:text-teal-300 pt-0.5">
                  Suggested action: {factor.suggestedAction}
                </div>
              </div>
            ))}
          </div>
        )}

        {result.receiverNotice && (
          <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
            {result.receiverNotice}
          </div>
        )}
      </div>

      {/* Interactive Pre-Payment Verification Checklist */}
      <SafetyChecklist
        items={result.checklistItems}
        checkedIds={checkedIds}
        onToggle={toggleChecklist}
        tier={result.tier}
      />

      {/* Progressive Disclosure: Detailed Assessment & What-If Simulator */}
      <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowDetailed((prev) => !prev)}
          aria-expanded={showDetailed}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F6] dark:hover:bg-slate-800/40 transition-colors"
        >
          <div>
            <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Detailed Assessment &amp; What-If Explorer
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              View simulated heuristic dimensions and test hypothetical changes
            </div>
          </div>
          {showDetailed ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {showDetailed && (
          <div className="px-5 pb-5 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {result.dimensions.map((dim) => {
                const pct = Math.round((dim.score / dim.maxScore) * 100);
                return (
                  <div key={dim.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {dim.label}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {dim.score} / {dim.maxScore}
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${palette.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {dim.summary}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Confidence & Data Quality Notes (RSK-012) */}
            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 text-xs space-y-1">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                Assessment Confidence: {result.confidenceLevel}
              </div>
              <ul className="space-y-0.5 text-slate-600 dark:text-slate-400">
                {result.dataQualityNotes.map((note, idx) => (
                  <li key={idx}>• {note}</li>
                ))}
              </ul>
            </div>

            {paymentInput && (
              <WhatIfComparison
                baseInput={paymentInput}
                baseResult={result}
                personalProfile={personalProfile}
                showNumericScore={showNumericScore}
              />
            )}
          </div>
        )}
      </div>

      {/* Emergency Guidance Shortcut for High Risk */}
      {result.tier === 'high' && (
        <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <LifeBuoy className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-slate-100">
                Already sent money or shared a PIN/OTP?
              </strong>{' '}
              View immediate reporting steps for India’s Cyber Fraud Helpline 1930.
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={onOpenEmergencyHelp}>
            Emergency Guidance
          </Button>
        </div>
      )}

      {/* Primary Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Button variant="secondary" onClick={onStartAgain}>
          <RotateCcw className="w-4 h-4" />
          <span>Start Another Check</span>
        </Button>

        <Button
          variant={isSaved ? 'secondary' : 'primary'}
          onClick={onSaveToActivity}
          disabled={isSaved}
        >
          <BookmarkCheck className="w-4 h-4" />
          <span>{isSaved ? 'Saved to Activity' : 'Save to Activity'}</span>
        </Button>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        {result.disclaimer}
      </p>
    </div>
  );
}
