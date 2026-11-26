import { ArrowLeft, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import {
  assessShieldSenseRisk,
  inferAnswersFromSituation,
  SHIELDSENSE_QUESTIONS,
} from '../../services/riskEngine';
import {
  ActivityRecord,
  AnswerChoice,
  AssessmentResult,
  PersonalSafetyProfile,
  ShieldSenseInput,
} from '../../types/upi';
import { AssessmentResultView } from '../protect/AssessmentResultView';

interface ShieldSenseFlowProps {
  initialSituationText?: string;
  personalProfile: PersonalSafetyProfile;
  showNumericScore: boolean;
  onExit: () => void;
  onSaveRecord: (record: ActivityRecord) => void;
  onOpenEmergencyHelp: () => void;
}

const STEP_GROUPS: {
  key: 'intent' | 'mechanics' | 'social' | 'verification';
  title: string;
  subtitle: string;
}[] = [
  {
    key: 'intent',
    title: 'What the payment is about',
    subtitle: 'Check whether an offer, refund, or return is prompting this request.',
  },
  {
    key: 'mechanics',
    title: 'How they asked you to act',
    subtitle: 'Check for QR codes, UPI PIN prompts, or unexpected collect requests.',
  },
  {
    key: 'social',
    title: 'Caller behavior & pressure',
    subtitle: 'Check for impersonation, remote-access requests, or urgency.',
  },
  {
    key: 'verification',
    title: 'Who you are dealing with',
    subtitle: 'Confirm whether the recipient has been independently verified.',
  },
];

export function ShieldSenseFlow({
  initialSituationText = '',
  personalProfile,
  showNumericScore,
  onExit,
  onSaveRecord,
  onOpenEmergencyHelp,
}: ShieldSenseFlowProps) {
  const [phase, setPhase] = useState<'describe' | 'questions' | 'result'>(
    initialSituationText ? 'questions' : 'describe'
  );
  const [groupIndex, setGroupIndex] = useState(0);
  const [situationText, setSituationText] = useState(initialSituationText);
  const [amountText, setAmountText] = useState('');
  const [receiverId, setReceiverId] = useState('');
  const [answers, setAnswers] = useState<Record<string, AnswerChoice>>(() =>
    initialSituationText ? inferAnswersFromSituation(initialSituationText) : {}
  );
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [isSaved, setIsSaved] = useState(false);

  const currentGroup = STEP_GROUPS[groupIndex];

  const visibleQuestions = useMemo(() => {
    return SHIELDSENSE_QUESTIONS.filter(
      (q) =>
        q.stepGroup === currentGroup.key &&
        (!q.condition || q.condition(answers))
    );
  }, [currentGroup.key, answers]);

  const handleStartQuestions = () => {
    if (situationText.trim()) {
      const inferred = inferAnswersFromSituation(situationText);
      setAnswers((prev) => ({ ...inferred, ...prev }));
    }
    setGroupIndex(0);
    setPhase('questions');
  };

  const handleSelectAnswer = (qId: string, val: AnswerChoice) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  const handleFinishQuestions = () => {
    const parsedAmount = Number(amountText);
    const inputPayload: ShieldSenseInput = {
      situationText,
      receiverId,
      amount:
        amountText.trim() && Number.isFinite(parsedAmount) && parsedAmount > 0
          ? parsedAmount
          : null,
      answers,
    };
    const computed = assessShieldSenseRisk(inputPayload, personalProfile);
    setResult(computed);
    setIsSaved(false);
    setPhase('result');
  };

  const handleSave = () => {
    if (!result || isSaved) return;
    const now = new Date();
    const parsedAmount = Number(amountText);
    const amountVal =
      amountText.trim() && Number.isFinite(parsedAmount) && parsedAmount > 0
        ? parsedAmount
        : null;

    const record: ActivityRecord = {
      id: `SHD-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: now.toISOString(),
      dateLabel: `Today, ${now.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })}`,
      source: 'shieldsense',
      amount: amountVal,
      receiverId: receiverId.trim() || 'Situational check',
      tier: result.tier,
      statusLabel: result.statusLabel,
      simulatedScore: result.simulatedScore,
      shortReason:
        result.detectedScamPatterns.length > 0
          ? result.detectedScamPatterns.slice(0, 2).join(' & ')
          : 'Contextual ShieldSense check completed',
      reviewStatus: result.tier === 'low' ? 'Reviewed' : 'Needs Review',
      shieldSenseInput: {
        situationText,
        receiverId,
        amount: amountVal,
        answers: { ...answers },
      },
      result,
    };
    onSaveRecord(record);
    setIsSaved(true);
  };

  const handleStartAgain = () => {
    setSituationText('');
    setAmountText('');
    setReceiverId('');
    setAnswers({});
    setResult(null);
    setIsSaved(false);
    setGroupIndex(0);
    setPhase('describe');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-slate-100 min-h-[36px]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Safety</span>
        </button>

        <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
          ShieldSense · Contextual Scam Check
        </span>
      </div>

      {/* PHASE 1: DESCRIBE SITUATION OR JUMP STRAIGHT IN */}
      {phase === 'describe' && (
        <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 sm:p-7 space-y-6">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-900 dark:text-slate-100">
              Let&rsquo;s check whether this situation looks suspicious.
            </h2>
            <p className="text-sm text-zinc-600 dark:text-slate-400 mt-1">
              Answer a few questions. You don&rsquo;t need to know how scams work.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="ss-situation"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Describe what happened in your own words (optional)
              </label>
              <textarea
                id="ss-situation"
                rows={3}
                value={situationText}
                onChange={(e) => setSituationText(e.target.value)}
                placeholder="For example: Someone claiming to be courier support asked me to scan a QR code to receive a ₹1,200 refund..."
                className="w-full p-3 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Rule-based keyword matching helps pre-fill relevant questions—you can review or change every answer next.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ss-amount"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Amount mentioned, if any (optional)
                </label>
                <input
                  id="ss-amount"
                  type="number"
                  min={1}
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                  placeholder="₹ Amount"
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
                />
              </div>

              <div>
                <label
                  htmlFor="ss-receiver"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Receiver UPI ID, if shared (optional)
                </label>
                <input
                  id="ss-receiver"
                  type="text"
                  value={receiverId}
                  onChange={(e) => setReceiverId(e.target.value)}
                  placeholder="e.g., refund.desk99@okaxis"
                  className="w-full h-10 px-3 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() =>
                setSituationText(
                  'Caller claiming to be bank support asked me to install AnyDesk and approve a collect request to stop account suspension.'
                )
              }
              className="text-xs font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400 inline-flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Try a sample situation</span>
            </button>

            <Button size="lg" onClick={handleStartQuestions}>
              <span>Start Guided Check</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* PHASE 2: PROGRESSIVE GUIDED QUESTIONS */}
      {phase === 'questions' && (
        <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 sm:p-7 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-slate-400">
              <span className="font-mono tabular-nums font-semibold text-teal-700 dark:text-teal-400">
                Section {groupIndex + 1} of {STEP_GROUPS.length}
              </span>
              <span>{currentGroup.title}</span>
            </div>
            <div className="h-1.5 bg-zinc-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-700 dark:bg-teal-500 transition-all duration-300"
                style={{
                  width: `${((groupIndex + 1) / STEP_GROUPS.length) * 100}%`,
                }}
              />
            </div>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              {currentGroup.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {currentGroup.subtitle}
            </p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {visibleQuestions.map((q) => {
              const selected = answers[q.id];
              return (
                <div key={q.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {q.question}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {q.helperText}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(['yes', 'no', 'unsure'] as AnswerChoice[]).map((choice) => {
                      const active = selected === choice;
                      const label =
                        choice === 'yes'
                          ? 'Yes'
                          : choice === 'no'
                            ? 'No'
                            : 'Not sure';
                      return (
                        <button
                          key={choice}
                          type="button"
                          onClick={() => handleSelectAnswer(q.id, choice)}
                          className={`px-4 py-2 rounded-lg border text-xs font-semibold transition-colors min-h-[38px] ${
                            active
                              ? 'bg-teal-700 border-teal-700 text-white dark:bg-teal-600 dark:border-teal-600'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="secondary"
              onClick={() => {
                if (groupIndex === 0) {
                  setPhase('describe');
                } else {
                  setGroupIndex((idx) => idx - 1);
                }
              }}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </Button>

            {groupIndex < STEP_GROUPS.length - 1 ? (
              <Button onClick={() => setGroupIndex((idx) => idx + 1)}>
                <span>Next Questions</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button onClick={handleFinishQuestions}>
                <ShieldCheck className="w-4 h-4" />
                <span>Analyze Situation</span>
              </Button>
            )}
          </div>
        </div>
      )}

      {/* PHASE 3: SHIELDSENSE RESULTS */}
      {phase === 'result' && result && (
        <AssessmentResultView
          result={result}
          amount={amountText ? Number(amountText) : null}
          receiverId={receiverId}
          personalProfile={personalProfile}
          showNumericScore={showNumericScore}
          onSaveToActivity={handleSave}
          isSaved={isSaved}
          onStartAgain={handleStartAgain}
          onOpenEmergencyHelp={onOpenEmergencyHelp}
        />
      )}
    </div>
  );
}
