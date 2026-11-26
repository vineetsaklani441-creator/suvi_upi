import {
  AlertCircle,
  ArrowLeft,
  BookmarkCheck,
  Link2,
  MessageSquareText,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { getRiskPalette, RiskIndicator } from '../../components/ui/RiskIndicator';
import {
  analyzeSuspiciousMessage,
  SAMPLE_SCAM_MESSAGES,
} from '../../services/messageAnalyzer';
import {
  ActivityRecord,
  MessageAnalysisResult,
  MessageSource,
} from '../../types/upi';

interface MessageAnalyzerFlowProps {
  showNumericScore: boolean;
  onExit: () => void;
  onSaveRecord: (record: ActivityRecord) => void;
}

const SOURCES: MessageSource[] = ['SMS', 'WhatsApp', 'Email', 'Other'];

export function MessageAnalyzerFlow({
  showNumericScore,
  onExit,
  onSaveRecord,
}: MessageAnalyzerFlowProps) {
  const [source, setSource] = useState<MessageSource>('SMS');
  const [messageText, setMessageText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<MessageAnalysisResult | null>(null);
  const [isSaved, setIsSaved] = useState(false);

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) {
      setErrorMsg('Paste an SMS, WhatsApp, or email message to analyze.');
      return;
    }
    setErrorMsg(null);
    const res = analyzeSuspiciousMessage(messageText, source);
    setAnalysis(res);
    setIsSaved(false);
  };

  const handleSave = () => {
    if (!analysis || isSaved) return;
    const now = new Date();
    const record: ActivityRecord = {
      id: `MSG-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: now.toISOString(),
      dateLabel: `Today, ${now.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })}`,
      source: 'message_check',
      amount: null,
      receiverId: `${analysis.source} message`,
      tier: analysis.tier,
      statusLabel: analysis.statusLabel,
      simulatedScore: analysis.simulatedScore,
      shortReason:
        analysis.indicators[0]?.title || `${analysis.source} message check`,
      reviewStatus: analysis.tier === 'low' ? 'Reviewed' : 'Needs Review',
      messageText,
      result: {
        tier: analysis.tier,
        statusLabel: analysis.statusLabel,
        primaryMessage:
          analysis.tier === 'high'
            ? 'Do not click links or respond to this message.'
            : analysis.tier === 'moderate'
              ? 'Verify this message via the official app.'
              : 'No obvious scam patterns detected.',
        secondaryMessage: analysis.summary,
        simulatedScore: analysis.simulatedScore,
        source: 'message_check',
        confidenceLevel: 'Moderate',
        dataQualityNotes: [`Evaluated ${analysis.source} text locally.`],
        detectedScamPatterns: analysis.indicators.map((i) => i.title),
        factors: analysis.indicators.map((ind) => ({
          id: ind.id,
          indicator: ind.title,
          explanation: `${ind.explanation} (Matched: "${ind.matchedText}")`,
          importance: ind.importance,
          suggestedAction:
            analysis.recommendations[0] ||
            'Verify through an official contact channel.',
        })),
        recommendedActions: analysis.recommendations,
        thingsToAvoid: [
          'Do not tap shortened links or share OTPs/UPI PINs.',
        ],
        dimensions: [],
        checklistItems: [],
        receiverNotice: null,
        disclaimer: analysis.disclaimer,
      },
    };
    onSaveRecord(record);
    setIsSaved(true);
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
          Scam Message Analyzer · Local rule check
        </span>
      </div>

      {/* Input Card */}
      <form
        onSubmit={handleAnalyze}
        className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-900 dark:text-slate-100">
            Analyze a suspicious SMS, WhatsApp, or email
          </h2>
          <p className="text-sm text-zinc-600 dark:text-slate-400 mt-1">
            Paste the message text below to inspect urgency cues, impersonation terms, and suspicious links locally using simulated rule matching.
          </p>
        </div>

        {/* Source Chips */}
        <div>
          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Where did you receive this message?
          </span>
          <div className="flex flex-wrap gap-2">
            {SOURCES.map((s) => {
              const active = source === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSource(s)}
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-teal-700 border-teal-700 text-white dark:bg-teal-600'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300'
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        {/* Textarea */}
        <div>
          <label
            htmlFor="scam-msg-input"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Message content
          </label>
          <textarea
            id="scam-msg-input"
            rows={4}
            value={messageText}
            onChange={(e) => {
              setMessageText(e.target.value);
              setErrorMsg(null);
            }}
            placeholder="Paste the SMS, WhatsApp message, or email text here..."
            className="w-full p-3 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
          />
        </div>

        {/* Sample Messages */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>Try sample:</span>
          </span>
          {SAMPLE_SCAM_MESSAGES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => {
                setSource(sample.source);
                setMessageText(sample.text);
                setErrorMsg(null);
                setAnalysis(null);
              }}
              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
            >
              {sample.label}
            </button>
          ))}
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

        <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button type="submit" size="lg">
            <MessageSquareText className="w-4 h-4" />
            <span>Analyze Message</span>
          </Button>
        </div>
      </form>

      {/* Results */}
      {analysis && (
        <div className="space-y-5" aria-live="polite">
          <div
            className={`rounded-xl border p-5 ${getRiskPalette(analysis.tier).surface}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RiskIndicator
                tier={analysis.tier}
                label={analysis.statusLabel}
                simulatedScore={analysis.simulatedScore}
                showScore={showNumericScore}
                size="md"
              />
              <span className="text-xs text-zinc-600 dark:text-slate-400">
                Source: {analysis.source} · Simulated rule-based analysis
              </span>
            </div>
            <p className="text-sm font-medium text-zinc-900 dark:text-slate-100 mt-3 leading-relaxed">
              {analysis.summary}
            </p>
            <p className="text-xs text-zinc-600 dark:text-slate-400 mt-2">
              {analysis.disclaimer}
            </p>
          </div>

          {/* Detected URLs */}
          {analysis.detectedUrls.length > 0 && (
            <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-slate-100 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                <span>Links Found Inside Message</span>
              </h3>
              <div className="divide-y divide-[#E7E5E0] dark:divide-slate-800">
                {analysis.detectedUrls.map((u) => (
                  <div key={u.url} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="font-mono text-xs text-zinc-900 dark:text-slate-100 break-all">
                      {u.url}
                    </div>
                    <div
                      className={`text-xs ${
                        u.suspicious
                          ? 'text-red-700 dark:text-red-400 font-medium'
                          : 'text-zinc-600 dark:text-slate-400'
                      }`}
                    >
                      {u.reason}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Extracted Indicators */}
          <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E7E5E0] dark:border-slate-800">
              <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-slate-100">
                Extracted Scam Indicators
              </h3>
            </div>
            {analysis.indicators.length === 0 ? (
              <div className="p-5 text-xs text-zinc-600 dark:text-slate-400">
                No suspicious urgency, link, impersonation, or credential-trap phrases matched.
              </div>
            ) : (
              <div className="divide-y divide-[#E7E5E0] dark:divide-slate-800">
                {analysis.indicators.map((ind) => (
                  <div key={ind.id} className="p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-zinc-900 dark:text-slate-100">
                        {ind.title}
                      </span>
                      <span className="font-mono text-zinc-500 dark:text-slate-400">
                        Matched: &ldquo;{ind.matchedText}&rdquo;
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-slate-400">
                      {ind.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recommendations */}
          <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-2.5">
            <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-slate-100">
              Recommended Actions
            </h3>
            <ul className="space-y-2">
              {analysis.recommendations.map((rec, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-xs sm:text-sm text-zinc-700 dark:text-slate-300"
                >
                  <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="secondary"
              onClick={() => {
                setMessageText('');
                setAnalysis(null);
                setIsSaved(false);
              }}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Analyze Another Message</span>
            </Button>

            <Button
              variant={isSaved ? 'secondary' : 'primary'}
              onClick={handleSave}
              disabled={isSaved}
            >
              <BookmarkCheck className="w-4 h-4" />
              <span>{isSaved ? 'Saved to Activity' : 'Save to Activity'}</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
