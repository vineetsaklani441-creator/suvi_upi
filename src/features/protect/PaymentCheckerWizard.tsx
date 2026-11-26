import { AlertCircle, ArrowLeft, ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { SIMULATED_RECEIVER_REGISTRY } from '../../data/receivers';
import { assessPaymentRisk } from '../../services/riskEngine';
import {
  ActivityRecord,
  AssessmentResult,
  PaymentChannelType,
  PaymentCheckInput,
  PaymentContextCategory,
  PersonalSafetyProfile,
} from '../../types/upi';
import { AssessmentResultView } from './AssessmentResultView';

interface PaymentCheckerWizardProps {
  initialInput?: PaymentCheckInput;
  personalProfile: PersonalSafetyProfile;
  showNumericScore: boolean;
  onExit: () => void;
  onSaveRecord: (record: ActivityRecord) => void;
  onOpenEmergencyHelp: () => void;
}

const DEFAULT_PAYMENT_INPUT: PaymentCheckInput = {
  amount: 0,
  receiverId: '',
  paymentType: 'person_to_person',
  description: '',
  timeOfDay: new Date().toTimeString().slice(0, 5),
  isNewReceiver: true,
  isUrgent: false,
  hasRepeatedPayments: false,
  isUnusuallyLarge: false,
  unexpectedContact: false,
  contextCategory: 'none',
};

const CONTEXT_CATEGORIES: { id: PaymentContextCategory; label: string }[] = [
  { id: 'none', label: 'None of these' },
  { id: 'refund_or_cashback', label: 'Refund or cashback' },
  { id: 'prize_or_lottery', label: 'Prize or reward' },
  { id: 'unexpected_collect', label: 'Collect request' },
  { id: 'kyc_or_verification', label: 'Account / KYC verification' },
  { id: 'job_or_task', label: 'Job or prepaid task' },
  { id: 'investment_return', label: 'Investment return' },
  { id: 'urgent_support', label: 'Customer support' },
];

export function PaymentCheckerWizard({
  initialInput,
  personalProfile,
  showNumericScore,
  onExit,
  onSaveRecord,
  onOpenEmergencyHelp,
}: PaymentCheckerWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [input, setInput] = useState<PaymentCheckInput>(
    initialInput || DEFAULT_PAYMENT_INPUT
  );
  const [amountText, setAmountText] = useState<string>(
    initialInput && initialInput.amount > 0 ? String(initialInput.amount) : ''
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [isSaved, setIsSaved] = useState(false);

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountText);
    if (!amountText.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMsg('Please enter the payment amount in INR to continue.');
      return;
    }
    if (numericAmount > 1000000) {
      setErrorMsg('Please enter a simulated amount up to ₹10,00,000.');
      return;
    }
    setErrorMsg(null);
    const trimmedRec = input.receiverId.trim().toLowerCase();
    const isFamiliar = personalProfile.familiarReceivers.some(
      (r) => r.trim().toLowerCase() === trimmedRec
    );
    setInput((prev) => ({
      ...prev,
      amount: numericAmount,
      isUnusuallyLarge: prev.isUnusuallyLarge || numericAmount > personalProfile.typicalMax,
      isNewReceiver: isFamiliar ? false : prev.isNewReceiver,
    }));
    setStep(2);
  };

  const handleGenerateAssessment = () => {
    const computed = assessPaymentRisk(input, personalProfile);
    setResult(computed);
    setIsSaved(false);
    setStep(3);
  };

  const handleSave = () => {
    if (!result || isSaved) return;
    const now = new Date();
    const record: ActivityRecord = {
      id: `CHK-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: now.toISOString(),
      dateLabel: `Today, ${now.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })}`,
      source: 'payment_check',
      amount: input.amount,
      receiverId: input.receiverId.trim() || 'Not specified',
      tier: result.tier,
      statusLabel: result.statusLabel,
      simulatedScore: result.simulatedScore,
      shortReason:
        result.factors[0]?.indicator ||
        'No major warning signs in simulated check',
      reviewStatus: result.tier === 'low' ? 'Reviewed' : 'Needs Review',
      paymentInput: { ...input },
      result,
    };
    onSaveRecord(record);
    setIsSaved(true);
  };

  const handleStartAgain = () => {
    setInput(DEFAULT_PAYMENT_INPUT);
    setAmountText('');
    setResult(null);
    setIsSaved(false);
    setErrorMsg(null);
    setStep(1);
  };

  const toggleBool = (
    key:
      | 'isNewReceiver'
      | 'isUrgent'
      | 'hasRepeatedPayments'
      | 'isUnusuallyLarge'
      | 'unexpectedContact',
    val: boolean
  ) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <div className="space-y-6">
      {/* Top Progress Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Protect</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono tabular-nums font-semibold text-teal-700 dark:text-teal-400">
            Step {step} of 3
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {step === 1
              ? 'Payment details'
              : step === 2
                ? 'Situation context'
                : 'Assessment'}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 bg-zinc-200 dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-teal-700 dark:bg-teal-500 transition-all duration-300"
          style={{ width: `${(step / 3) * 100}%` }}
        />
      </div>

      {/* STEP 1: PAYMENT DETAILS */}
      {step === 1 && (
        <form
          onSubmit={handleStep1Next}
          className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 sm:p-7 space-y-6"
        >
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-900 dark:text-slate-100">
              How much are you being asked to pay?
            </h2>
            <p className="text-sm text-zinc-600 dark:text-slate-400 mt-1">
              Enter the amount and basic details. Only the amount is required to start.
            </p>
          </div>

          <div className="space-y-5">
            {/* Amount in INR */}
            <div>
              <label
                htmlFor="pay-amount"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Amount in INR (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-base font-semibold text-slate-500">
                  ₹
                </span>
                <input
                  id="pay-amount"
                  type="number"
                  min={1}
                  max={1000000}
                  inputMode="numeric"
                  value={amountText}
                  onChange={(e) => {
                    setAmountText(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="e.g., 5000"
                  className="w-full h-12 pl-9 pr-4 text-lg font-mono font-semibold tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 dark:focus:border-teal-500"
                />
              </div>
              {/* Quick Amount Chips */}
              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                {[500, 2000, 10000, 25000].map((presetAmt) => (
                  <button
                    key={presetAmt}
                    type="button"
                    onClick={() => {
                      setAmountText(String(presetAmt));
                      setErrorMsg(null);
                    }}
                    className="px-2.5 py-1 rounded-md text-xs font-mono tabular-nums bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 transition-colors"
                  >
                    ₹{presetAmt.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Type */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Who are you paying?
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: 'person_to_person',
                      label: 'Person to person',
                      hint: 'Individual, seller, caller, or friend',
                    },
                    {
                      id: 'merchant',
                      label: 'Merchant payment',
                      hint: 'Shop, biller, or verified business checkout',
                    },
                  ] as { id: PaymentChannelType; label: string; hint: string }[]
                ).map((opt) => {
                  const active = input.paymentType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setInput((prev) => ({ ...prev, paymentType: opt.id }))
                      }
                      className={`p-3.5 rounded-lg border text-left transition-colors ${
                        active
                          ? 'bg-teal-50 border-teal-400 text-teal-950 dark:bg-teal-950/50 dark:border-teal-600 dark:text-teal-100'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <div className="text-sm font-semibold">{opt.label}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {opt.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Receiver ID & Description */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pay-receiver"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Receiver UPI ID (optional)
                </label>
                <input
                  id="pay-receiver"
                  type="text"
                  list="checker-demo-receivers"
                  value={input.receiverId}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, receiverId: e.target.value }))
                  }
                  placeholder="e.g., name@okaxis"
                  className="w-full h-10 px-3 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
                />
                <datalist id="checker-demo-receivers">
                  {personalProfile.familiarReceivers.map((id) => (
                    <option key={id} value={id}>
                      Trusted Familiar Receiver
                    </option>
                  ))}
                  {SIMULATED_RECEIVER_REGISTRY.filter(
                    (r) => !personalProfile.familiarReceivers.includes(r.id)
                  ).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="pay-desc"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  What is this payment for? (optional)
                </label>
                <input
                  id="pay-desc"
                  type="text"
                  value={input.description}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="e.g., Refund, rent, order"
                  className="w-full h-10 px-3 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
                />
              </div>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-center gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-lg px-3.5 py-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Lock className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>We never ask for your UPI PIN, OTP, or bank password.</span>
            </div>
            <Button type="submit" size="lg" className="w-full sm:w-auto">
              <span>Continue to Context</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </form>
      )}

      {/* STEP 2: CONTEXT QUESTIONS */}
      {step === 2 && (
        <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 sm:p-7 space-y-6">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-900 dark:text-slate-100">
              A few quick context questions
            </h2>
            <p className="text-sm text-zinc-600 dark:text-slate-400 mt-1">
              Understanding why and how this payment was requested helps surface scam signals.
            </p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(
              [
                {
                  key: 'isNewReceiver',
                  question: 'Is this a new or unfamiliar receiver?',
                },
                {
                  key: 'isUrgent',
                  question: 'Is someone pressuring you to pay urgently?',
                },
                {
                  key: 'unexpectedContact',
                  question: 'Did someone contact you unexpectedly about this payment?',
                },
                {
                  key: 'isUnusuallyLarge',
                  question: 'Is this amount unusually large compared to your usual payments?',
                },
                {
                  key: 'hasRepeatedPayments',
                  question: 'Have you already sent multiple payments for this today?',
                },
              ] as {
                key:
                  | 'isNewReceiver'
                  | 'isUrgent'
                  | 'hasRepeatedPayments'
                  | 'isUnusuallyLarge'
                  | 'unexpectedContact';
                question: string;
              }[]
            ).map((item) => {
              const val = input[item.key];
              return (
                <div
                  key={item.key}
                  className="py-3.5 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {item.question}
                  </span>
                  <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 self-start sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleBool(item.key, true)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                        val
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBool(item.key, false)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                        !val
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Context Category Selection Chips */}
          <div className="pt-2">
            <span className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-2.5">
              Is this payment associated with any of the following? (optional)
            </span>
            <div className="flex flex-wrap gap-2">
              {CONTEXT_CATEGORIES.map((cat) => {
                const active = input.contextCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setInput((prev) => ({ ...prev, contextCategory: cat.id }))
                    }
                    className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                      active
                        ? 'bg-teal-700 border-teal-700 text-white dark:bg-teal-600 dark:border-teal-600'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" onClick={() => setStep(1)}>
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </Button>
            <Button size="lg" onClick={handleGenerateAssessment}>
              <ShieldCheck className="w-4 h-4" />
              <span>View Safety Assessment</span>
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3: RESULTS */}
      {step === 3 && result && (
        <AssessmentResultView
          result={result}
          amount={input.amount}
          receiverId={input.receiverId}
          paymentInput={input}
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
