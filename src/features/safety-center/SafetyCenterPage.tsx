import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  LifeBuoy,
  MessageSquareText,
  MessageSquareWarning,
  QrCode,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Drawer } from '../../components/ui/Drawer';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { QuickAction } from '../../components/ui/QuickAction';
import { RED_FLAG_QUIZ, SCAM_GUIDES } from '../../data/scamGuides';
import { SafetySubRoute } from '../../services/router';
import {
  ActivityRecord,
  PersonalSafetyProfile,
  ScamGuide,
} from '../../types/upi';
import { MessageAnalyzerFlow } from '../protect/MessageAnalyzerFlow';
import { QrAnalyzerFlow } from '../protect/QrAnalyzerFlow';
import { ShieldSenseFlow } from '../shieldsense/ShieldSenseFlow';
import { EmergencyGuidancePanel } from './EmergencyGuidancePanel';

interface SafetyCenterPageProps {
  subRoute: SafetySubRoute;
  personalProfile: PersonalSafetyProfile;
  showNumericScore: boolean;
  prefillSituationText?: string;
  onNavigate: (path: string) => void;
  onSaveRecord: (record: ActivityRecord) => void;
}

export function SafetyCenterPage({
  subRoute,
  personalProfile,
  showNumericScore,
  prefillSituationText = '',
  onNavigate,
  onSaveRecord,
}: SafetyCenterPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeGuide, setActiveGuide] = useState<ScamGuide | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});

  const categories = useMemo(() => {
    const unique = Array.from(new Set(SCAM_GUIDES.map((g) => g.category)));
    return ['All', ...unique];
  }, []);

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SCAM_GUIDES.filter((g) => {
      const matchesCat =
        selectedCategory === 'All' || g.category === selectedCategory;
      const matchesQuery =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.shortSummary.toLowerCase().includes(q) ||
        g.howItWorks.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [searchQuery, selectedCategory]);

  // Nested Sub-Routes inside Safety Center
  if (subRoute === 'shieldsense') {
    return (
      <ShieldSenseFlow
        initialSituationText={prefillSituationText}
        personalProfile={personalProfile}
        showNumericScore={showNumericScore}
        onExit={() => onNavigate('/safety')}
        onSaveRecord={onSaveRecord}
        onOpenEmergencyHelp={() => onNavigate('/safety/emergency')}
      />
    );
  }

  if (subRoute === 'message_checker') {
    return (
      <MessageAnalyzerFlow
        showNumericScore={showNumericScore}
        onExit={() => onNavigate('/safety')}
        onSaveRecord={onSaveRecord}
      />
    );
  }

  if (subRoute === 'qr_checker') {
    return (
      <QrAnalyzerFlow
        showNumericScore={showNumericScore}
        onExit={() => onNavigate('/safety')}
        onSaveRecord={onSaveRecord}
      />
    );
  }

  if (subRoute === 'emergency') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Emergency Mode"
          subtitle="Immediate steps if you have already sent money to a suspected scammer or shared a PIN, OTP, or remote screen access."
          backLabel="Back to Safety"
          onBack={() => onNavigate('/safety')}
        />
        <EmergencyGuidancePanel />
      </div>
    );
  }

  // Guides + Quiz view (/safety/guides) OR Main Safety Hub (/safety)
  const isGuidesOnly = subRoute === 'guides';

  return (
    <div className="space-y-8">
      <PageHeader
        title={isGuidesOnly ? 'Scam Guides & Awareness Practice' : 'Safety Center'}
        subtitle={
          isGuidesOnly
            ? 'Browse Indian UPI scam patterns, warning signs, and spot-the-red-flag practice scenarios.'
            : 'Your toolkit for evaluating suspicious requests, inspecting messages and QR codes, and learning how UPI scams operate.'
        }
        backLabel={isGuidesOnly ? 'Back to Safety' : undefined}
        onBack={isGuidesOnly ? () => onNavigate('/safety') : undefined}
        actions={
          !isGuidesOnly && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onNavigate('/safety/emergency')}
              className="border-red-200 text-red-800 hover:bg-red-50 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/40"
            >
              <LifeBuoy className="w-4 h-4" aria-hidden="true" />
              <span>Emergency Mode (1930)</span>
            </Button>
          )
        }
      />

      {!isGuidesOnly && (
        <>
          {/* Toolkit Grid */}
          <section aria-labelledby="toolkit-heading" className="space-y-3">
            <h2
              id="toolkit-heading"
              className="font-display text-sm font-bold text-zinc-900 dark:text-slate-100"
            >
              Interactive Safety Tools
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <QuickAction
                icon={MessageSquareWarning}
                title="ShieldSense"
                description="Answer simple contextual questions when a caller, refund, or request feels suspicious."
                emphasized
                onClick={() => onNavigate('/safety/shieldsense')}
              />
              <QuickAction
                icon={MessageSquareText}
                title="Scam Message Analyzer"
                description="Inspect SMS, WhatsApp, or email text for shortened URLs, KYC threats, and credential lures."
                onClick={() => onNavigate('/safety/message-checker')}
              />
              <QuickAction
                icon={QrCode}
                title="QR Safety Analyzer"
                description="Decode a QR screenshot or URI to inspect hidden payee addresses and amounts before scanning."
                onClick={() => onNavigate('/safety/qr-checker')}
              />
            </div>
          </section>

          {/* Core Pre-Payment Rules Strip */}
          <section className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-slate-100">
              <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span>Three Golden UPI Safety Rules</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-zinc-600 dark:text-slate-400 leading-relaxed pt-1">
              <div>
                <strong className="text-zinc-900 dark:text-slate-100 block mb-0.5">
                  01. PIN is only to send money
                </strong>
                You never enter a UPI PIN or scan a QR code to receive a refund, cashback, or prize.
              </div>
              <div>
                <strong className="text-zinc-900 dark:text-slate-100 block mb-0.5">
                  02. Never share screens during payments
                </strong>
                Legitimate bank or courier agents never ask you to install AnyDesk, TeamViewer, or QuickSupport.
              </div>
              <div>
                <strong className="text-zinc-900 dark:text-slate-100 block mb-0.5">
                  03. Verify outside the chat
                </strong>
                Always confirm urgent or KYC warnings using the official app or helpline on your bank card.
              </div>
            </div>
          </section>
        </>
      )}

      {/* Scam Guide Library */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-slate-100">
            Scam Prevention Guides
          </h2>
          {!isGuidesOnly && (
            <button
              type="button"
              onClick={() => onNavigate('/safety/guides')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
            >
              <span>Dedicated guides view</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-4 space-y-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scam guides (e.g., QR code, refund, digital arrest, AnyDesk)..."
              aria-label="Search scam guides"
              className="w-full h-10 pl-9 pr-3 text-sm bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 rounded-lg text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400 focus:outline-none focus:border-teal-600"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-teal-700 text-white dark:bg-teal-600'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {filteredGuides.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-5 h-5" />}
            title="No scam guides match your search"
            description="Try searching for terms like refund, QR, collect, OTP, or select All categories."
            actionLabel="Show All Guides"
            onAction={() => {
              setSearchQuery('');
              setSelectedCategory('All');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGuides.map((guide) => (
              <button
                key={guide.id}
                type="button"
                onClick={() => setActiveGuide(guide)}
                className="text-left bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 hover:border-teal-600/60 dark:hover:border-teal-500/60 rounded-xl p-5 flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-zinc-500 dark:text-slate-400">
                    {guide.category} · {guide.severityHint}
                  </div>
                  <h3 className="font-display text-base font-bold text-zinc-900 dark:text-slate-100">
                    {guide.title}
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-slate-400 leading-relaxed">
                    {guide.shortSummary}
                  </p>
                </div>

                <div className="flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400 pt-1">
                  <span>Read full guide</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Spot-the-Red-Flag Practice Quiz */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-slate-100">
            Practice: Spot the Red Flag
          </h2>
          <p className="text-xs text-zinc-600 dark:text-slate-400 mt-0.5">
            Test how you would respond to realistic UPI payment scenarios.
          </p>
        </div>

        <div className="space-y-4">
          {RED_FLAG_QUIZ.map((item, idx) => {
            const chosenId = quizAnswers[item.id];
            const chosenOpt = item.options.find((o) => o.id === chosenId);

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-3"
              >
                <div className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                  Scenario 0{idx + 1} · {item.scenarioTitle}
                </div>
                <p className="text-sm text-zinc-800 dark:text-slate-200 leading-relaxed">
                  {item.messagePrompt}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {item.options.map((opt) => {
                    const selected = chosenId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setQuizAnswers((prev) => ({ ...prev, [item.id]: opt.id }))
                        }
                        className={`p-3 rounded-lg border text-left text-xs font-medium transition-colors ${
                          selected
                            ? opt.isCorrect
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-700 dark:text-emerald-200'
                              : 'bg-red-50 border-red-400 text-red-950 dark:bg-red-950/40 dark:border-red-700 dark:text-red-200'
                            : 'bg-[#FAF9F6] border-[#E7E5E0] text-zinc-700 hover:border-zinc-300 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {chosenOpt && (
                  <div
                    className={`flex items-start gap-2 text-xs p-3 rounded-lg ${
                      chosenOpt.isCorrect
                        ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
                        : 'bg-red-50 text-red-900 dark:bg-red-950/30 dark:text-red-200'
                    }`}
                  >
                    {chosenOpt.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <span>{chosenOpt.feedback}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Guide Detail Drawer */}
      <Drawer
        open={Boolean(activeGuide)}
        onClose={() => setActiveGuide(null)}
        title={activeGuide?.title || 'Scam Guide'}
        subtitle={
          activeGuide
            ? `${activeGuide.category} · ${activeGuide.severityHint}`
            : undefined
        }
      >
        {activeGuide && (
          <div className="space-y-5 text-sm">
            <div>
              <h3 className="font-display text-xs font-bold text-zinc-500 dark:text-slate-400">
                1. How the scam works
              </h3>
              <p className="text-zinc-700 dark:text-slate-300 mt-1.5 leading-relaxed">
                {activeGuide.howItWorks}
              </p>
            </div>

            <div>
              <h3 className="font-display text-xs font-bold text-zinc-500 dark:text-slate-400">
                2. Warning signs
              </h3>
              <ul className="mt-1.5 space-y-1.5 list-disc pl-5 text-zinc-700 dark:text-slate-300 text-xs sm:text-sm">
                {activeGuide.warningSigns.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-xs font-bold text-zinc-500 dark:text-slate-400">
                3. What scammers commonly say or do
              </h3>
              <div className="mt-1.5 space-y-2">
                {activeGuide.whatScammersSay.map((quote, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 text-xs italic text-zinc-700 dark:text-slate-300"
                  >
                    {quote}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-display text-xs font-bold text-red-700 dark:text-red-400">
                4. What you should never do
              </h3>
              <ul className="mt-1.5 space-y-1.5 list-disc pl-5 text-zinc-700 dark:text-slate-300 text-xs sm:text-sm">
                {activeGuide.whatNeverToDo.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-xs font-bold text-teal-700 dark:text-teal-400">
                5. How to verify safely
              </h3>
              <ul className="mt-1.5 space-y-1.5 list-disc pl-5 text-zinc-700 dark:text-slate-300 text-xs sm:text-sm">
                {activeGuide.howToVerifySafely.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
              <h3 className="font-display text-xs font-bold text-amber-900 dark:text-amber-300">
                6. If you have already sent money
              </h3>
              <ul className="mt-1.5 space-y-1.5 list-disc pl-5 text-amber-950 dark:text-amber-200 text-xs sm:text-sm">
                {activeGuide.ifAlreadyPaid.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
