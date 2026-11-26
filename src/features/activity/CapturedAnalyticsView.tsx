import { BarChart3, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatINR } from '../../services/riskEngine';
import {
  ActivityRecord,
  CapturedTransaction,
  PersonalSafetyProfile,
} from '../../types/upi';

interface CapturedAnalyticsViewProps {
  transactions: CapturedTransaction[];
  records: ActivityRecord[];
  profile: PersonalSafetyProfile;
  onOpenCaptureModal: () => void;
}

export function CapturedAnalyticsView({
  transactions,
  records,
  profile,
  onOpenCaptureModal,
}: CapturedAnalyticsViewProps) {
  const analytics = useMemo(() => {
    const completed = transactions.filter((tx) => tx.status === 'success');
    const sent = completed.filter((tx) => tx.direction === 'sent');
    const received = completed.filter((tx) => tx.direction === 'received');

    const totalSent = sent.reduce((sum, tx) => sum + tx.amount, 0);
    const totalReceived = received.reduce((sum, tx) => sum + tx.amount, 0);
    const avgSent = sent.length > 0 ? Math.round(totalSent / sent.length) : 0;

    // Group by local date key for chart + daily frequency
    const dayMap = new Map<
      string,
      { dateKey: string; label: string; sortTs: number; sent: number; received: number }
    >();
    for (const tx of completed) {
      const d = new Date(tx.timestamp);
      const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      });
      const existing = dayMap.get(dateKey) || {
        dateKey,
        label,
        sortTs: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(),
        sent: 0,
        received: 0,
      };
      if (tx.direction === 'sent') {
        existing.sent += tx.amount;
      } else {
        existing.received += tx.amount;
      }
      dayMap.set(dateKey, existing);
    }

    const dailySeries = Array.from(dayMap.values())
      .sort((a, b) => a.sortTs - b.sortTs)
      .slice(-7);

    const activeDays = Math.max(1, dayMap.size);
    const avgTxPerActiveDay = (completed.length / activeDays).toFixed(1);

    // App-wise breakdown
    const appMap = new Map<string, { app: string; count: number; sentTotal: number }>();
    for (const tx of completed) {
      const curr = appMap.get(tx.appSource) || {
        app: tx.appSource,
        count: 0,
        sentTotal: 0,
      };
      curr.count += 1;
      if (tx.direction === 'sent') curr.sentTotal += tx.amount;
      appMap.set(tx.appSource, curr);
    }
    const appBreakdown = Array.from(appMap.values()).sort(
      (a, b) => b.sentTotal - a.sentTotal || b.count - a.count
    );

    // Personal baseline deviations from real transactions
    const aboveTypicalTxns = sent.filter((tx) => tx.amount > profile.typicalMax);
    const lateNightTxns = completed.filter((tx) => {
      const h = new Date(tx.timestamp).getHours();
      return h < profile.usualStartHour || h > profile.usualEndHour;
    });

    // Data completeness metrics (ANL-012)
    const confirmedCount = transactions.filter((tx) => !tx.needsConfirmation).length;
    const needsConfirmCount = transactions.filter((tx) => tx.needsConfirmation).length;
    const withUtrCount = transactions.filter(
      (tx) => tx.referenceId && tx.referenceId !== 'Not captured'
    ).length;

    // Assessment risk breakdown
    const riskCounts = {
      high: records.filter((r) => r.tier === 'high').length,
      moderate: records.filter((r) => r.tier === 'moderate').length,
      low: records.filter((r) => r.tier === 'low').length,
    };

    return {
      totalSent,
      totalReceived,
      avgSent,
      completedCount: completed.length,
      avgTxPerActiveDay,
      dailySeries,
      appBreakdown,
      aboveTypicalTxns,
      lateNightTxns,
      confirmedCount,
      needsConfirmCount,
      withUtrCount,
      riskCounts,
    };
  }, [transactions, records, profile]);

  if (transactions.length === 0 && records.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="w-5 h-5" />}
        title="No captured activity to analyze yet"
        description="Log or parse UPI notifications in the Transactions tab to view your real spending summary, app breakdown, and safety patterns."
        actionLabel="Add / Parse Notification"
        onAction={onOpenCaptureModal}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Honest Scope Disclosure */}
      <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3">
        <Info className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
        <span>
          All insights below are computed strictly from the{' '}
          <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
            {transactions.length}
          </strong>{' '}
          UPI transactions and{' '}
          <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
            {records.length}
          </strong>{' '}
          safety assessments stored locally on this device.
        </span>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Total Outgoing (Sent)
          </div>
          <div className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {formatINR(analytics.totalSent)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Avg outgoing: {formatINR(analytics.avgSent)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Total Incoming (Received)
          </div>
          <div className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
            {formatINR(analytics.totalReceived)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {analytics.avgTxPerActiveDay} txns / active day
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Data Completeness
          </div>
          <div className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {analytics.confirmedCount} / {transactions.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Confirmed · {analytics.withUtrCount} with UTR
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Safety Check Signals
          </div>
          <div className="font-mono text-xl font-bold text-red-700 dark:text-red-400 tabular-nums mt-1">
            {analytics.riskCounts.high} High
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {analytics.riskCounts.moderate} Moderate · {analytics.riskCounts.low} Low
          </div>
        </div>
      </div>

      {/* Charts + App Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Daily Outgoing vs. Incoming Flow
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Completed UPI entries grouped by transaction date (last 7 active days).
            </p>
          </div>

          {analytics.dailySeries.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
              Add completed UPI transactions to view daily cashflow.
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                    tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                  />
                  <Tooltip
                    formatter={(val) => formatINR(Number(val ?? 0))}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                    }}
                  />
                  <Bar dataKey="sent" name="Sent" fill="#0f766e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="received" name="Received" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Payment App Breakdown */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Payment App Breakdown
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Distribution of logged transactions by source app.
            </p>
          </div>

          {analytics.appBreakdown.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No completed app transactions yet.
            </p>
          ) : (
            <div className="space-y-3">
              {analytics.appBreakdown.map((item) => {
                const maxSent = Math.max(
                  1,
                  ...analytics.appBreakdown.map((a) => a.sentTotal)
                );
                const pct =
                  item.sentTotal > 0
                    ? Math.max(8, Math.round((item.sentTotal / maxSent) * 100))
                    : 8;
                return (
                  <div key={item.app} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {item.app}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {item.count} {item.count === 1 ? 'txn' : 'txns'} · {formatINR(item.sentTotal)} sent
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-700 dark:bg-teal-500 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Behavioral & Safety Pattern Insights */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
          Personal Safety Profile Observations
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-start gap-2.5">
            {analytics.aboveTypicalTxns.length > 0 ? (
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Typical Range Check (Ceiling: {formatINR(profile.typicalMax)})
              </div>
              <p className="text-slate-600 dark:text-slate-400">
                {analytics.aboveTypicalTxns.length > 0
                  ? `${analytics.aboveTypicalTxns.length} recorded outgoing transfer(s) exceeded your typical range ceiling.`
                  : 'All recorded outgoing transfers fell within your typical personal spending limit.'}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-start gap-2.5">
            {analytics.lateNightTxns.length > 0 ? (
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Usual Hours Check ({String(profile.usualStartHour).padStart(2, '0')}:00–
                {String(profile.usualEndHour).padStart(2, '0')}:00)
              </div>
              <p className="text-slate-600 dark:text-slate-400">
                {analytics.lateNightTxns.length > 0
                  ? `${analytics.lateNightTxns.length} transaction(s) occurred outside your configured usual payment hours.`
                  : 'All logged transactions occurred during your normal active hours.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
