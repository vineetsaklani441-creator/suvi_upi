import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Info,
  Pencil,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Drawer } from '../../components/ui/Drawer';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { RiskIndicator } from '../../components/ui/RiskIndicator';
import {
  getTransactionOriginLabel,
  TransactionItem,
} from '../../components/ui/TransactionItem';
import { formatINR } from '../../services/riskEngine';
import {
  ActivityRecord,
  CapturedTransaction,
  PaymentAppSource,
  PaymentCheckInput,
  PersonalSafetyProfile,
  ReviewStatus,
  TransactionDirection,
  TransactionStatus,
  UserSettings,
} from '../../types/upi';
import { CapturedAnalyticsView } from './CapturedAnalyticsView';

interface ActivityPageProps {
  transactions: CapturedTransaction[];
  records: ActivityRecord[];
  profile: PersonalSafetyProfile;
  settings: UserSettings;
  routeTransactionId: string | null;
  onNavigate: (path: string) => void;
  onUpdateReviewStatus: (id: string, status: ReviewStatus) => void;
  onDeleteRecord: (id: string) => void;
  onUpdateTransaction: (tx: CapturedTransaction) => void;
  onDeleteTransaction: (id: string) => void;
  onOpenCaptureModal: () => void;
  onRerunPaymentCheck: (input: PaymentCheckInput) => void;
  onStartNewCheck: () => void;
}

type ActivityTab = 'transactions' | 'assessments' | 'insights';

type AssessmentFilter =
  | 'all'
  | 'low'
  | 'moderate'
  | 'high'
  | 'shieldsense'
  | 'payment_check'
  | 'message_check'
  | 'qr_check';

type SortOption = 'newest' | 'highest_risk' | 'highest_amount';
type AmountBucket = 'all' | 'under_500' | '500_to_5000' | 'over_5000';
type DateRangeFilter = 'all' | 'today' | '7d' | '30d';
type OriginFilter = 'all' | 'captured' | 'manual' | 'demo' | 'incomplete';

const APP_SOURCES: ('all' | PaymentAppSource)[] = [
  'all',
  'GPay',
  'SuperMoney',
  'PhonePe',
  'Paytm',
  'BHIM / Generic UPI',
  'Manual Entry',
];

function formatDateGroupLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((todayStart - targetStart) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function matchesDateRange(iso: string, range: DateRangeFilter): boolean {
  if (range === 'all') return true;
  const d = new Date(iso);
  const now = new Date();
  if (range === 'today') {
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  }
  const days = range === '7d' ? 7 : 30;
  return Date.now() - d.getTime() <= days * 24 * 60 * 60 * 1000;
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ActivityPage({
  transactions,
  records,
  profile,
  settings,
  routeTransactionId,
  onNavigate,
  onUpdateReviewStatus,
  onDeleteRecord,
  onUpdateTransaction,
  onDeleteTransaction,
  onOpenCaptureModal,
  onRerunPaymentCheck,
  onStartNewCheck,
}: ActivityPageProps) {
  const matchedRouteTx = useMemo(
    () =>
      routeTransactionId
        ? transactions.find((t) => t.id === routeTransactionId) || null
        : null,
    [transactions, routeTransactionId]
  );

  const matchedRouteRecord = useMemo(
    () =>
      routeTransactionId
        ? records.find((r) => r.id === routeTransactionId) || null
        : null,
    [records, routeTransactionId]
  );

  const [activeTab, setActiveTab] = useState<ActivityTab>(
    matchedRouteRecord ? 'assessments' : 'transactions'
  );

  useEffect(() => {
    if (matchedRouteRecord) {
      setActiveTab('assessments');
    } else if (matchedRouteTx) {
      setActiveTab('transactions');
    }
  }, [matchedRouteRecord, matchedRouteTx]);

  // Transaction Ledger Filters
  const [txSearch, setTxSearch] = useState('');
  const [txAppFilter, setTxAppFilter] = useState<'all' | PaymentAppSource>('all');
  const [txDirectionFilter, setTxDirectionFilter] = useState<'all' | TransactionDirection>('all');
  const [txAmountBucket, setTxAmountBucket] = useState<AmountBucket>('all');
  const [txDateRange, setTxDateRange] = useState<DateRangeFilter>('all');
  const [txOriginFilter, setTxOriginFilter] = useState<OriginFilter>('all');

  // Inline Editing inside Transaction Drawer
  const [editingTx, setEditingTx] = useState<CapturedTransaction | null>(null);

  // Assessment Filters
  const [filter, setFilter] = useState<AssessmentFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(8);

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return [...transactions]
      .filter((tx) => {
        if (!matchesDateRange(tx.timestamp, txDateRange)) return false;
        if (txAppFilter !== 'all' && tx.appSource !== txAppFilter) return false;
        if (txDirectionFilter !== 'all' && tx.direction !== txDirectionFilter) return false;

        if (txOriginFilter === 'demo' && !tx.isDemoSeed) return false;
        if (
          txOriginFilter === 'manual' &&
          !(tx.appSource === 'Manual Entry' || tx.userCorrected)
        ) {
          return false;
        }
        if (
          txOriginFilter === 'captured' &&
          (tx.isDemoSeed || tx.appSource === 'Manual Entry')
        ) {
          return false;
        }
        if (
          txOriginFilter === 'incomplete' &&
          !(tx.needsConfirmation || !tx.referenceId || tx.referenceId === 'Not captured')
        ) {
          return false;
        }

        if (txAmountBucket === 'under_500' && tx.amount >= 500) return false;
        if (txAmountBucket === '500_to_5000' && (tx.amount < 500 || tx.amount > 5000)) {
          return false;
        }
        if (txAmountBucket === 'over_5000' && tx.amount <= 5000) return false;

        if (
          q &&
          !tx.counterparty.toLowerCase().includes(q) &&
          !tx.referenceId.toLowerCase().includes(q) &&
          !tx.category.toLowerCase().includes(q) &&
          !tx.appSource.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [
    transactions,
    txSearch,
    txAppFilter,
    txDirectionFilter,
    txAmountBucket,
    txDateRange,
    txOriginFilter,
  ]);

  const groupedTransactions = useMemo(() => {
    const groups: { label: string; items: CapturedTransaction[] }[] = [];
    for (const tx of filteredTransactions) {
      const label = formatDateGroupLabel(tx.timestamp);
      const last = groups[groups.length - 1];
      if (last && last.label === label) {
        last.items.push(tx);
      } else {
        groups.push({ label, items: [tx] });
      }
    }
    return groups;
  }, [filteredTransactions]);

  const filteredAndSortedRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = records.filter((rec) => {
      const matchesFilter =
        filter === 'all'
          ? true
          : filter === 'low' || filter === 'moderate' || filter === 'high'
            ? rec.tier === filter
            : rec.source === filter;

      const matchesSearch =
        !q ||
        rec.receiverId.toLowerCase().includes(q) ||
        rec.shortReason.toLowerCase().includes(q) ||
        rec.id.toLowerCase().includes(q);

      return matchesFilter && matchesSearch;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'highest_risk') return b.simulatedScore - a.simulatedScore;
      if (sortBy === 'highest_amount') return (b.amount || 0) - (a.amount || 0);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [records, filter, sortBy, searchQuery]);

  const displayedRecords = filteredAndSortedRecords.slice(0, visibleCount);

  const handleExportCsv = () => {
    const header = [
      'ID',
      'Timestamp',
      'App',
      'Direction',
      'Amount_INR',
      'Counterparty',
      'Status',
      'Reference_UTR',
      'Category',
      'Origin',
      'Confidence',
      'Needs_Confirmation',
    ];
    const rows = filteredTransactions.map((tx) =>
      [
        tx.id,
        tx.timestamp,
        tx.appSource,
        tx.direction,
        tx.amount,
        `"${tx.counterparty.replace(/"/g, '""')}"`,
        tx.status,
        tx.referenceId,
        `"${tx.category.replace(/"/g, '""')}"`,
        getTransactionOriginLabel(tx),
        tx.confidence,
        tx.needsConfirmation,
      ].join(',')
    );
    downloadFile(
      `upi-shield-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      [header.join(','), ...rows].join('\n'),
      'text/csv;charset=utf-8;'
    );
  };

  const handleExportJson = () => {
    downloadFile(
      `upi-shield-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify({ transactions, assessments: records }, null, 2),
      'application/json'
    );
  };

  const sourceLabel = (src: ActivityRecord['source']) => {
    switch (src) {
      case 'shieldsense':
        return 'ShieldSense';
      case 'message_check':
        return 'Message Check';
      case 'qr_check':
        return 'QR Check';
      default:
        return 'Payment Check';
    }
  };

  const resetTxFilters = () => {
    setTxSearch('');
    setTxAppFilter('all');
    setTxDirectionFilter('all');
    setTxAmountBucket('all');
    setTxDateRange('all');
    setTxOriginFilter('all');
  };

  const anyTxFilterActive =
    Boolean(txSearch) ||
    txAppFilter !== 'all' ||
    txDirectionFilter !== 'all' ||
    txAmountBucket !== 'all' ||
    txDateRange !== 'all' ||
    txOriginFilter !== 'all';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity"
        subtitle="Review captured or user-entered UPI activity, inspect transaction details, and revisit saved safety checks."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={onOpenCaptureModal}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add / Parse Notification</span>
            </Button>
            <Button size="sm" onClick={onStartNewCheck}>
              New Safety Check
            </Button>
          </>
        }
      />

      {/* Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E0] dark:border-slate-800 pb-3">
        <div className="inline-flex p-1 rounded-lg bg-zinc-100 dark:bg-slate-900 border border-[#E7E5E0] dark:border-slate-800">
          {(
            [
              { id: 'transactions', label: `Transactions (${transactions.length})` },
              { id: 'assessments', label: `Safety Checks (${records.length})` },
              { id: 'insights', label: 'Insights' },
            ] as { id: ActivityTab; label: string }[]
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-zinc-900 dark:text-slate-100 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {transactions.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-slate-100 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E7E5E0] dark:border-slate-800 bg-white dark:bg-slate-900"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-slate-100 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E7E5E0] dark:border-slate-800 bg-white dark:bg-slate-900"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>JSON</span>
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: UNIFIED TRANSACTIONS LEDGER */}
      {activeTab === 'transactions' && (
        <div className="space-y-4">
          {/* Honest Local Ledger Notice */}
          <div className="flex items-start gap-2.5 text-xs text-zinc-600 dark:text-slate-400 bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl px-4 py-3">
            <Info className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Records shown here come from parsed notifications, manual entries, or labeled demo examples stored on this device. UPI Shield never accesses live bank statements or NPCI servers.
            </span>
          </div>

          {/* Search & Filters */}
          <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-4 relative">
                <Search
                  className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder="Search counterparty, UTR ref, category..."
                  aria-label="Search transactions"
                  className="w-full h-10 pl-9 pr-3 text-sm bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 rounded-lg text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400 focus:outline-none focus:border-teal-600"
                />
              </div>

              <div className="md:col-span-2">
                <select
                  value={txDateRange}
                  onChange={(e) => setTxDateRange(e.target.value as DateRangeFilter)}
                  aria-label="Filter by date range"
                  className="w-full h-10 px-2.5 text-xs font-medium bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 rounded-lg text-zinc-700 dark:text-slate-300"
                >
                  <option value="all">All dates</option>
                  <option value="today">Today</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={txAppFilter}
                  onChange={(e) => setTxAppFilter(e.target.value as 'all' | PaymentAppSource)}
                  aria-label="Filter by payment source"
                  className="w-full h-10 px-2.5 text-xs font-medium bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 rounded-lg text-zinc-700 dark:text-slate-300"
                >
                  {APP_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src === 'all' ? 'All Sources' : src}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={txDirectionFilter}
                  onChange={(e) =>
                    setTxDirectionFilter(e.target.value as 'all' | TransactionDirection)
                  }
                  aria-label="Filter by direction"
                  className="w-full h-10 px-2.5 text-xs font-medium bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 rounded-lg text-zinc-700 dark:text-slate-300"
                >
                  <option value="all">Sent &amp; Received</option>
                  <option value="sent">Sent Only</option>
                  <option value="received">Received Only</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={txAmountBucket}
                  onChange={(e) => setTxAmountBucket(e.target.value as AmountBucket)}
                  aria-label="Filter by amount range"
                  className="w-full h-10 px-2.5 text-xs font-medium bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 rounded-lg text-zinc-700 dark:text-slate-300"
                >
                  <option value="all">Any Amount</option>
                  <option value="under_500">Under ₹500</option>
                  <option value="500_to_5000">₹500 – ₹5,000</option>
                  <option value="over_5000">Over ₹5,000</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All records' },
                    { id: 'captured', label: 'Parsed notifications' },
                    { id: 'manual', label: 'User-entered' },
                    { id: 'demo', label: 'Demo samples' },
                    { id: 'incomplete', label: 'Incomplete / confirm' },
                  ] as { id: OriginFilter; label: string }[]
                ).map((o) => {
                  const active = txOriginFilter === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setTxOriginFilter(o.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                        active
                          ? 'bg-teal-700 text-white dark:bg-teal-600'
                          : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>

              {anyTxFilterActive && (
                <button
                  type="button"
                  onClick={resetTxFilters}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {groupedTransactions.length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="w-5 h-5" />}
              title={
                transactions.length === 0
                  ? 'No transactions in your local ledger'
                  : 'No matching transactions'
              }
              description={
                transactions.length === 0
                  ? 'Paste a GPay, SuperMoney, PhonePe, or Bank SMS notification, or log a missing transaction manually.'
                  : 'Try clearing your search, date range, or origin filters.'
              }
              actionLabel={
                transactions.length === 0 ? 'Add / Parse Notification' : 'Clear Filters'
              }
              onAction={() => {
                if (transactions.length === 0) {
                  onOpenCaptureModal();
                } else {
                  resetTxFilters();
                }
              }}
            />
          ) : (
            <div className="space-y-5">
              {groupedTransactions.map((group) => (
                <div key={group.label} className="space-y-2">
                  <div className="text-xs font-bold text-zinc-500 dark:text-slate-400 px-1">
                    {group.label}
                  </div>
                  <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-[#EFECE6] dark:divide-slate-800">
                    {group.items.map((tx) => (
                      <TransactionItem
                        key={tx.id}
                        transaction={tx}
                        compact={settings.compactActivityView}
                        onSelect={(selected) => {
                          setEditingTx(null);
                          onNavigate(`/activity/${encodeURIComponent(selected.id)}`);
                        }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SAFETY ASSESSMENTS */}
      {activeTab === 'assessments' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by receiver ID, reason, or check ID..."
                  aria-label="Search assessment activity"
                  className="w-full h-10 pl-9 pr-3 text-sm bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 rounded-lg text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400 focus:outline-none focus:border-teal-600"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort assessments"
                className="h-10 px-3 text-xs font-medium bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 rounded-lg text-zinc-700 dark:text-slate-300 focus:outline-none focus:border-teal-600"
              >
                <option value="newest">Newest first</option>
                <option value="highest_risk">Highest risk signals</option>
                <option value="highest_amount">Highest amount</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'low', label: 'Low Risk' },
                  { id: 'moderate', label: 'Moderate Risk' },
                  { id: 'high', label: 'High Risk' },
                  { id: 'payment_check', label: 'Payment Checks' },
                  { id: 'shieldsense', label: 'ShieldSense' },
                  { id: 'message_check', label: 'Messages' },
                  { id: 'qr_check', label: 'QR Codes' },
                ] as { id: AssessmentFilter; label: string }[]
              ).map((f) => {
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setFilter(f.id);
                      setVisibleCount(8);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-teal-700 text-white dark:bg-teal-600'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredAndSortedRecords.length === 0 ? (
            <EmptyState
              icon={<Clock className="w-5 h-5" />}
              title={records.length === 0 ? 'No saved safety checks yet' : 'No matching assessments'}
              description={
                records.length === 0
                  ? 'Run a Payment Check, ShieldSense, Message Analyzer, or QR Check and save it here.'
                  : 'Adjust your search or selected filters to view stored assessments.'
              }
              actionLabel={records.length === 0 ? 'Check a Payment' : 'Clear Filters'}
              onAction={() => {
                if (records.length === 0) {
                  onStartNewCheck();
                } else {
                  setFilter('all');
                  setSearchQuery('');
                }
              }}
            />
          ) : (
            <div className="space-y-4">
              <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-[#EFECE6] dark:divide-slate-800">
                {displayedRecords.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onNavigate(`/activity/${encodeURIComponent(rec.id)}`)}
                    className={`w-full text-left px-5 ${
                      settings.compactActivityView ? 'py-2.5' : 'py-4'
                    } hover:bg-[#FAF9F6] dark:hover:bg-slate-800/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm">
                        <span className="font-mono font-bold text-zinc-900 dark:text-slate-100 tabular-nums">
                          {rec.amount !== null ? formatINR(rec.amount) : sourceLabel(rec.source)}
                        </span>
                        <span className="font-mono text-xs text-zinc-600 dark:text-slate-400 truncate">
                          {rec.receiverId}
                        </span>
                        {rec.isDemoSeed && (
                          <span className="text-[11px] text-zinc-400 dark:text-slate-500">
                            · Demo example
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-zinc-600 dark:text-slate-400 truncate">
                        {rec.shortReason}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="sm:text-right">
                        <RiskIndicator
                          tier={rec.tier}
                          label={rec.statusLabel}
                          simulatedScore={rec.simulatedScore}
                          showScore={settings.showNumericScore}
                        />
                        <div className="text-[11px] text-zinc-500 dark:text-slate-400 mt-0.5">
                          {sourceLabel(rec.source)} · {rec.dateLabel} · {rec.reviewStatus}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-400" aria-hidden="true" />
                    </div>
                  </button>
                ))}
              </div>

              {visibleCount < filteredAndSortedRecords.length && (
                <div className="flex justify-center pt-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setVisibleCount((c) => c + 8)}
                  >
                    Show more ({filteredAndSortedRecords.length - visibleCount} remaining)
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CAPTURED DATA INSIGHTS */}
      {activeTab === 'insights' && (
        <CapturedAnalyticsView
          transactions={transactions}
          records={records}
          profile={profile}
          onOpenCaptureModal={onOpenCaptureModal}
        />
      )}

      {/* TRANSACTION DETAIL & EDIT DRAWER (/activity/:txId) */}
      <Drawer
        open={Boolean(matchedRouteTx)}
        onClose={() => {
          setEditingTx(null);
          onNavigate('/activity');
        }}
        title={
          matchedRouteTx
            ? `${matchedRouteTx.appSource} · ${matchedRouteTx.id}`
            : 'Transaction Details'
        }
        subtitle={
          matchedRouteTx
            ? `${getTransactionOriginLabel(matchedRouteTx)} · ${new Date(
                matchedRouteTx.timestamp
              ).toLocaleString('en-IN')}`
            : undefined
        }
      >
        {matchedRouteTx && (
          <div className="space-y-5">
            {!editingTx ? (
              <>
                <div className="pb-4 border-b border-[#E7E5E0] dark:border-slate-800 space-y-1">
                  <div className="text-xs text-zinc-500 dark:text-slate-400 capitalize">
                    {matchedRouteTx.direction === 'received'
                      ? 'Money Received'
                      : 'Money Sent'}{' '}
                    · {matchedRouteTx.status}
                  </div>
                  <div
                    className={`font-mono text-2xl font-bold tabular-nums ${
                      matchedRouteTx.direction === 'received'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-zinc-900 dark:text-slate-100'
                    }`}
                  >
                    {matchedRouteTx.direction === 'received' ? '+' : '−'}
                    {formatINR(matchedRouteTx.amount)}
                  </div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-slate-100 pt-1">
                    {matchedRouteTx.counterparty}
                  </div>
                </div>

                {matchedRouteTx.needsConfirmation && (
                  <div className="flex items-start justify-between gap-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3.5 text-xs">
                    <div className="flex items-start gap-2 text-amber-900 dark:text-amber-200">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        Some fields were parsed with limited confidence or may be incomplete. Confirm or edit them.
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        onUpdateTransaction({
                          ...matchedRouteTx,
                          needsConfirmation: false,
                        })
                      }
                    >
                      Confirm
                    </Button>
                  </div>
                )}

                <div className="bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-4 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-zinc-500 dark:text-slate-400">Source App</div>
                    <div className="font-semibold text-zinc-900 dark:text-slate-100 mt-0.5">
                      {matchedRouteTx.appSource}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 dark:text-slate-400">Reference / UTR</div>
                    <div className="font-mono text-zinc-900 dark:text-slate-100 mt-0.5">
                      {matchedRouteTx.referenceId}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 dark:text-slate-400">Origin Type</div>
                    <div className="text-zinc-900 dark:text-slate-100 mt-0.5">
                      {getTransactionOriginLabel(matchedRouteTx)}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 dark:text-slate-400">Parse Confidence</div>
                    <div className="capitalize text-zinc-900 dark:text-slate-100 mt-0.5">
                      {matchedRouteTx.confidence}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 dark:text-slate-400">Category</div>
                    <div className="text-zinc-900 dark:text-slate-100 mt-0.5">
                      {matchedRouteTx.category}
                    </div>
                  </div>
                  {matchedRouteTx.notes && (
                    <div className="col-span-2">
                      <div className="text-zinc-500 dark:text-slate-400">Notes</div>
                      <div className="text-zinc-800 dark:text-slate-200 mt-0.5">
                        {matchedRouteTx.notes}
                      </div>
                    </div>
                  )}
                </div>

                {matchedRouteTx.rawNotificationText && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-zinc-700 dark:text-slate-300">
                      Captured Notification Text
                    </div>
                    <div className="p-3 rounded-lg bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 font-mono text-[11px] text-zinc-600 dark:text-slate-400 leading-relaxed">
                      {matchedRouteTx.rawNotificationText}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E7E5E0] dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setEditingTx({ ...matchedRouteTx })}
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit / Correct</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        onRerunPaymentCheck({
                          amount: matchedRouteTx.amount,
                          receiverId: matchedRouteTx.counterparty,
                          paymentType: 'person_to_person',
                          description: matchedRouteTx.category,
                          timeOfDay: new Date(matchedRouteTx.timestamp)
                            .toTimeString()
                            .slice(0, 5),
                          isNewReceiver: !profile.familiarReceivers.some((r) =>
                            matchedRouteTx.counterparty.toLowerCase().includes(r.toLowerCase())
                          ),
                          isUrgent: false,
                          hasRepeatedPayments: false,
                          isUnusuallyLarge: matchedRouteTx.amount > profile.typicalMax,
                          unexpectedContact: false,
                          contextCategory: 'none',
                        });
                      }}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Risk Check</span>
                    </Button>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onDeleteTransaction(matchedRouteTx.id);
                      onNavigate('/activity');
                    }}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </Button>
                </div>
              </>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="font-bold text-sm text-zinc-900 dark:text-slate-100">
                  Edit Transaction Record
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-zinc-500 mb-1">App Source</label>
                    <select
                      value={editingTx.appSource}
                      onChange={(e) =>
                        setEditingTx({
                          ...editingTx,
                          appSource: e.target.value as PaymentAppSource,
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
                    >
                      {APP_SOURCES.filter((a) => a !== 'all').map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-500 mb-1">Direction</label>
                    <select
                      value={editingTx.direction}
                      onChange={(e) =>
                        setEditingTx({
                          ...editingTx,
                          direction: e.target.value as TransactionDirection,
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
                    >
                      <option value="sent">Sent</option>
                      <option value="received">Received</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-500 mb-1">Amount (INR)</label>
                    <input
                      type="number"
                      value={editingTx.amount}
                      onChange={(e) =>
                        setEditingTx({ ...editingTx, amount: Number(e.target.value) })
                      }
                      className="w-full h-9 px-2.5 font-mono rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-500 mb-1">Status</label>
                    <select
                      value={editingTx.status}
                      onChange={(e) =>
                        setEditingTx({
                          ...editingTx,
                          status: e.target.value as TransactionStatus,
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
                    >
                      <option value="success">Success</option>
                      <option value="pending">Pending</option>
                      <option value="failed">Failed</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] text-zinc-500 mb-1">Counterparty</label>
                    <input
                      type="text"
                      value={editingTx.counterparty}
                      onChange={(e) =>
                        setEditingTx({ ...editingTx, counterparty: e.target.value })
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-500 mb-1">Category</label>
                    <input
                      type="text"
                      value={editingTx.category}
                      onChange={(e) =>
                        setEditingTx({ ...editingTx, category: e.target.value })
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-500 mb-1">Reference / UTR</label>
                    <input
                      type="text"
                      value={editingTx.referenceId}
                      onChange={(e) =>
                        setEditingTx({ ...editingTx, referenceId: e.target.value })
                      }
                      className="w-full h-9 px-2.5 font-mono rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] text-zinc-500 mb-1">Notes</label>
                    <input
                      type="text"
                      value={editingTx.notes || ''}
                      onChange={(e) =>
                        setEditingTx({ ...editingTx, notes: e.target.value })
                      }
                      placeholder="Add an optional personal note..."
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditingTx(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      onUpdateTransaction({
                        ...editingTx,
                        userCorrected: true,
                        needsConfirmation: false,
                      });
                      setEditingTx(null);
                    }}
                  >
                    Save Changes
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* ASSESSMENT DETAIL DRAWER (/activity/:recordId) */}
      <Drawer
        open={Boolean(matchedRouteRecord)}
        onClose={() => onNavigate('/activity')}
        title={
          matchedRouteRecord
            ? `${sourceLabel(matchedRouteRecord.source)} · ${matchedRouteRecord.id}`
            : 'Assessment Details'
        }
        subtitle={matchedRouteRecord?.dateLabel}
      >
        {matchedRouteRecord && (
          <div className="space-y-5">
            <div className="space-y-2 pb-4 border-b border-[#E7E5E0] dark:border-slate-800">
              <RiskIndicator
                tier={matchedRouteRecord.tier}
                label={matchedRouteRecord.statusLabel}
                simulatedScore={matchedRouteRecord.simulatedScore}
                showScore={settings.showNumericScore}
                size="md"
              />
              <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-slate-100">
                {matchedRouteRecord.result.primaryMessage}
              </h3>
              <p className="text-xs text-zinc-600 dark:text-slate-400 leading-relaxed">
                {matchedRouteRecord.result.secondaryMessage}
              </p>
            </div>

            <div className="bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-4 space-y-2 text-xs">
              <div className="font-semibold text-zinc-800 dark:text-slate-200">
                Recorded Inputs
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-zinc-500 dark:text-slate-400">Amount:</span>{' '}
                  <span className="font-mono font-semibold text-zinc-900 dark:text-slate-100 tabular-nums">
                    {matchedRouteRecord.amount !== null
                      ? formatINR(matchedRouteRecord.amount)
                      : 'Not specified'}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 dark:text-slate-400">Type:</span>{' '}
                  <span className="text-zinc-900 dark:text-slate-100">
                    {sourceLabel(matchedRouteRecord.source)}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-zinc-500 dark:text-slate-400">Target:</span>{' '}
                  <span className="font-mono text-zinc-900 dark:text-slate-100 break-all">
                    {matchedRouteRecord.receiverId}
                  </span>
                </div>
                {matchedRouteRecord.paymentInput?.description && (
                  <div className="col-span-2">
                    <span className="text-zinc-500 dark:text-slate-400">Note:</span>{' '}
                    <span className="text-zinc-800 dark:text-slate-200">
                      {matchedRouteRecord.paymentInput.description}
                    </span>
                  </div>
                )}
                {matchedRouteRecord.shieldSenseInput?.situationText && (
                  <div className="col-span-2">
                    <span className="text-zinc-500 dark:text-slate-400">Situation:</span>{' '}
                    <span className="text-zinc-800 dark:text-slate-200">
                      {matchedRouteRecord.shieldSenseInput.situationText}
                    </span>
                  </div>
                )}
                {matchedRouteRecord.messageText && (
                  <div className="col-span-2">
                    <span className="text-zinc-500 dark:text-slate-400">Message:</span>{' '}
                    <span className="text-zinc-800 dark:text-slate-200">
                      {matchedRouteRecord.messageText}
                    </span>
                  </div>
                )}
                {matchedRouteRecord.qrPayload && (
                  <div className="col-span-2">
                    <span className="text-zinc-500 dark:text-slate-400">QR Payload:</span>{' '}
                    <span className="font-mono text-zinc-800 dark:text-slate-200 break-all">
                      {matchedRouteRecord.qrPayload}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-zinc-800 dark:text-slate-200">
                Detected Factors
              </div>
              {matchedRouteRecord.result.factors.length === 0 ? (
                <p className="text-xs text-zinc-600 dark:text-slate-400">
                  No major warning indicators were recorded for this assessment.
                </p>
              ) : (
                <div className="space-y-2">
                  {matchedRouteRecord.result.factors.map((f) => (
                    <div
                      key={f.id}
                      className="p-3.5 rounded-lg border border-[#E7E5E0] dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1"
                    >
                      <div className="text-xs font-bold text-zinc-900 dark:text-slate-100">
                        {f.indicator}
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-slate-400 leading-relaxed">
                        {f.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E7E5E0] dark:border-slate-800">
              <div className="text-xs font-semibold text-zinc-700 dark:text-slate-300">
                Review Status
              </div>
              <div className="flex gap-2">
                {(['Needs Review', 'Reviewed'] as ReviewStatus[]).map((st) => {
                  const active = matchedRouteRecord.reviewStatus === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateReviewStatus(matchedRouteRecord.id, st)}
                      className={`flex-1 h-9 px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-teal-700 border-teal-700 text-white dark:bg-teal-600'
                          : 'bg-white border-[#E7E5E0] text-zinc-700 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {st === 'Reviewed' && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>{st}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E7E5E0] dark:border-slate-800">
              {matchedRouteRecord.paymentInput ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onRerunPaymentCheck(matchedRouteRecord.paymentInput!)}
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Re-run Check</span>
                </Button>
              ) : (
                <div />
              )}

              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onDeleteRecord(matchedRouteRecord.id);
                  onNavigate('/activity');
                }}
                className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Delete Entry</span>
              </Button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
