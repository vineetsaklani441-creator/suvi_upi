import {
  ArrowRight,
  MessageSquareText,
  MessageSquareWarning,
  Plus,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useMemo } from 'react';
import { AlertItem, SafetyAlert } from '../../components/ui/AlertItem';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { ProtectionStatus } from '../../components/ui/ProtectionStatus';
import { QuickAction } from '../../components/ui/QuickAction';
import { TransactionItem } from '../../components/ui/TransactionItem';
import { DEMO_PAYMENT_PRESETS } from '../../data/seedActivity';
import { getBridgeEnvironment } from '../../services/androidBridge';
import { formatINR } from '../../services/riskEngine';
import {
  ActivityRecord,
  CapturedTransaction,
  PaymentCheckInput,
  UserSettings,
} from '../../types/upi';

interface ProtectHomeProps {
  transactions: CapturedTransaction[];
  recentRecords: ActivityRecord[];
  alerts: SafetyAlert[];
  settings: UserSettings;
  onStartPaymentCheck: (preset?: PaymentCheckInput) => void;
  onNavigate: (path: string) => void;
  onOpenCaptureModal: () => void;
  onViewTransaction: (tx: CapturedTransaction) => void;
}

function isLocalToday(isoString: string): boolean {
  const d = new Date(isoString);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function ProtectHome({
  transactions,
  recentRecords,
  alerts,
  settings,
  onStartPaymentCheck,
  onNavigate,
  onOpenCaptureModal,
  onViewTransaction,
}: ProtectHomeProps) {
  const bridgeEnv = useMemo(() => getBridgeEnvironment(), []);

  const todaySummary = useMemo(() => {
    const todayCompleted = transactions.filter(
      (tx) => tx.status === 'success' && isLocalToday(tx.timestamp)
    );
    const spentToday = todayCompleted
      .filter((tx) => tx.direction === 'sent')
      .reduce((acc, tx) => acc + tx.amount, 0);
    const receivedToday = todayCompleted
      .filter((tx) => tx.direction === 'received')
      .reduce((acc, tx) => acc + tx.amount, 0);
    const includesDemo = todayCompleted.some((tx) => tx.isDemoSeed);

    return {
      paymentsToday: todayCompleted.length,
      spentToday,
      receivedToday,
      includesDemo,
    };
  }, [transactions]);

  return (
    <div className="space-y-7">
      {/* Section 1: Greeting Header */}
      <PageHeader
        title="Stay safe before you pay."
        subtitle="Verify unfamiliar UPI requests, inspect suspicious messages or QR codes, and keep track of your payment activity."
        actions={
          <Button variant="secondary" size="sm" onClick={onOpenCaptureModal}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add / Parse Notification</span>
          </Button>
        }
      />

      {/* Section 2: Real Protection Status */}
      <ProtectionStatus
        bridgeEnv={bridgeEnv}
        trackingEnabled={settings.notificationTrackingEnabled}
        onConfigurePermissions={() => onNavigate('/settings/permissions')}
        onCaptureNotification={onOpenCaptureModal}
      />

      {/* Section 3: Primary Action — Payment Safety Check */}
      <section
        aria-labelledby="primary-check-heading"
        className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-2xl p-6 sm:p-8"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="text-xs font-semibold text-teal-700 dark:text-teal-400">
              Pre-Payment Risk Check
            </div>
            <h2
              id="primary-check-heading"
              className="font-display text-xl sm:text-2xl font-bold text-zinc-900 dark:text-slate-100"
            >
              Check a payment before entering your UPI PIN.
            </h2>
            <p className="text-sm text-zinc-600 dark:text-slate-400 leading-relaxed">
              Enter the amount, recipient UPI ID, and situation cues to uncover red flags and verify safely before money leaves your account.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 shrink-0">
            <Button size="lg" onClick={() => onStartPaymentCheck()}>
              <span>Check a payment</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => onNavigate('/safety/emergency')}
            >
              <span>Emergency Mode</span>
            </Button>
          </div>
        </div>

        {settings.showDemoShortcuts && (
          <div className="mt-6 pt-4 border-t border-[#EFECE6] dark:border-slate-800 flex flex-wrap items-center gap-2">
            <span className="text-xs text-zinc-500 dark:text-slate-400 mr-1">
              Try a simulated example:
            </span>
            {DEMO_PAYMENT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onStartPaymentCheck(preset.input)}
                className="px-3 py-1.5 rounded-lg bg-[#FAF9F6] hover:bg-zinc-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-[#E7E5E0] dark:border-slate-800 text-xs font-medium text-zinc-700 dark:text-slate-300 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Section 4: 4 Quick Actions */}
      <section aria-labelledby="quick-actions-heading" className="space-y-3">
        <h2
          id="quick-actions-heading"
          className="font-display text-sm font-bold text-zinc-900 dark:text-slate-100"
        >
          Quick Safety Tools
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <QuickAction
            icon={ShieldCheck}
            title="Check payment"
            description="Assess amount, receiver & context before paying."
            onClick={() => onStartPaymentCheck()}
          />
          <QuickAction
            icon={MessageSquareText}
            title="Analyze message"
            description="Inspect suspicious SMS, WhatsApp, or email links."
            onClick={() => onNavigate('/safety/message-checker')}
          />
          <QuickAction
            icon={QrCode}
            title="Scan QR"
            description="Decode a QR image or URI before scanning in UPI."
            onClick={() => onNavigate('/safety/qr-checker')}
          />
          <QuickAction
            icon={MessageSquareWarning}
            title="ShieldSense"
            description="Guided check when a request feels urgent or odd."
            emphasized
            onClick={() => onNavigate('/safety/shieldsense')}
          />
        </div>
      </section>

      {/* Section 5: Today's Activity Overview */}
      <section aria-labelledby="today-overview-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="today-overview-heading"
            className="font-display text-sm font-bold text-zinc-900 dark:text-slate-100"
          >
            Today&rsquo;s Activity Overview
          </h2>
          <span className="text-xs text-zinc-500 dark:text-slate-400">
            {todaySummary.includesDemo
              ? 'Includes local demo entries · Stored on device'
              : 'From local & user-logged records'}
          </span>
        </div>

        {transactions.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="w-5 h-5" />}
            title="No local transactions recorded yet"
            description="Add a notification or log a payment manually to track today's UPI activity."
            actionLabel="Add / Parse Notification"
            onAction={onOpenCaptureModal}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-zinc-500 dark:text-slate-400">
                Payments Today
              </div>
              <div className="font-mono text-2xl font-bold text-zinc-900 dark:text-slate-100 tabular-nums mt-1">
                {todaySummary.paymentsToday}
              </div>
            </div>

            <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-zinc-500 dark:text-slate-400">
                Total Sent Today
              </div>
              <div className="font-mono text-2xl font-bold text-zinc-900 dark:text-slate-100 tabular-nums mt-1">
                {formatINR(todaySummary.spentToday)}
              </div>
            </div>

            <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-4">
              <div className="text-xs text-zinc-500 dark:text-slate-400">
                Total Received Today
              </div>
              <div className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                {formatINR(todaySummary.receivedToday)}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Section 6 & 7: Safety Alerts + Compact Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Safety Alerts */}
        <section
          aria-labelledby="safety-alerts-heading"
          className="lg:col-span-5 bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl overflow-hidden"
        >
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#EFECE6] dark:border-slate-800 flex items-center justify-between gap-2">
            <h2
              id="safety-alerts-heading"
              className="font-display text-sm font-bold text-zinc-900 dark:text-slate-100"
            >
              Safety Alerts
            </h2>
            <span className="font-mono text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
              {alerts.length}
            </span>
          </div>

          {alerts.length === 0 ? (
            <div className="p-6 text-xs text-zinc-500 dark:text-slate-400">
              No active warnings or unconfirmed entries. Always confirm recipient names inside your UPI app before paying.
            </div>
          ) : (
            <div className="divide-y divide-[#EFECE6] dark:divide-slate-800">
              {alerts.slice(0, 4).map((alert) => (
                <AlertItem key={alert.id} alert={alert} />
              ))}
            </div>
          )}
        </section>

        {/* Compact Recent Activity */}
        <section
          aria-labelledby="recent-activity-heading"
          className="lg:col-span-7 bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl overflow-hidden"
        >
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#EFECE6] dark:border-slate-800 flex items-center justify-between gap-3">
            <h2
              id="recent-activity-heading"
              className="font-display text-sm font-bold text-zinc-900 dark:text-slate-100"
            >
              Recent Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/activity')}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400 whitespace-nowrap"
            >
              View full activity
            </button>
          </div>

          {transactions.length === 0 ? (
            <div className="p-6 text-xs text-zinc-500 dark:text-slate-400">
              No transactions recorded yet. Use &ldquo;Add / Parse Notification&rdquo; or run a safety check ({recentRecords.length} saved assessments).
            </div>
          ) : (
            <div className="divide-y divide-[#EFECE6] dark:divide-slate-800">
              {transactions.slice(0, 4).map((tx) => (
                <TransactionItem
                  key={tx.id}
                  transaction={tx}
                  compact
                  onSelect={onViewTransaction}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
