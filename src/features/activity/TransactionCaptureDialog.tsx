import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import {
  buildDedupKey,
  parseUpiNotification,
  SAMPLE_NOTIFICATIONS,
} from '../../services/notificationParser';
import { formatINR } from '../../services/riskEngine';
import {
  CapturedTransaction,
  PaymentAppSource,
  TransactionDirection,
  TransactionStatus,
} from '../../types/upi';

interface TransactionCaptureDialogProps {
  open: boolean;
  onClose: () => void;
  existingTransactions: CapturedTransaction[];
  onSaveTransaction: (tx: CapturedTransaction) => { saved: boolean; duplicate?: boolean };
}

const APPS: PaymentAppSource[] = [
  'GPay',
  'SuperMoney',
  'PhonePe',
  'Paytm',
  'BHIM / Generic UPI',
  'Manual Entry',
];

export function TransactionCaptureDialog({
  open,
  onClose,
  existingTransactions,
  onSaveTransaction,
}: TransactionCaptureDialogProps) {
  const [mode, setMode] = useState<'parse' | 'manual'>('parse');
  const [rawText, setRawText] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // Editable draft (used both for user correction of parsed data and manual entry)
  const [draft, setDraft] = useState<Omit<CapturedTransaction, 'id'> | null>(null);

  // Manual fields
  const [manualApp, setManualApp] = useState<PaymentAppSource>('GPay');
  const [manualDirection, setManualDirection] = useState<TransactionDirection>('sent');
  const [manualAmount, setManualAmount] = useState('');
  const [manualCounterparty, setManualCounterparty] = useState('');
  const [manualRef, setManualRef] = useState('');
  const [manualCategory, setManualCategory] = useState('UPI Payment');

  const handleParse = () => {
    setDuplicateWarning(null);
    const parsed = parseUpiNotification(rawText);
    if (!parsed.success || !parsed.transaction) {
      setParseError(parsed.error || 'Could not parse notification.');
      setDraft(null);
      return;
    }
    setParseError(null);
    setDraft(parsed.transaction);

    const isDup = existingTransactions.some(
      (t) => t.dedupKey === parsed.transaction!.dedupKey
    );
    if (isDup) {
      setDuplicateWarning(
        'A transaction with matching reference ID or details already exists in your local ledger.'
      );
    }
  };

  const handleConfirmDraft = () => {
    if (!draft) return;
    const finalTx: CapturedTransaction = {
      ...draft,
      id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
      needsConfirmation: false,
      dedupKey: buildDedupKey(
        draft.amount,
        draft.counterparty,
        draft.direction,
        draft.referenceId,
        draft.timestamp
      ),
    };
    const res = onSaveTransaction(finalTx);
    if (res.duplicate) {
      setDuplicateWarning('Duplicate detected — transaction was not added twice.');
      return;
    }
    setRawText('');
    setDraft(null);
    setDuplicateWarning(null);
    onClose();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(manualAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setParseError('Enter a valid INR amount.');
      return;
    }
    if (!manualCounterparty.trim()) {
      setParseError('Enter the sender or receiver name / UPI ID.');
      return;
    }
    const ts = new Date().toISOString();
    const ref = manualRef.trim() || 'Not captured';
    const tx: CapturedTransaction = {
      id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
      appSource: manualApp,
      direction: manualDirection,
      amount: amt,
      counterparty: manualCounterparty.trim(),
      status: 'success',
      timestamp: ts,
      referenceId: ref,
      confidence: 'high',
      needsConfirmation: false,
      userCorrected: true,
      category: manualCategory.trim() || 'UPI Payment',
      dedupKey: buildDedupKey(amt, manualCounterparty.trim(), manualDirection, ref, ts),
    };
    const res = onSaveTransaction(tx);
    if (res.duplicate) {
      setParseError('A matching transaction already exists in your ledger.');
      return;
    }
    setManualAmount('');
    setManualCounterparty('');
    setManualRef('');
    setParseError(null);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add or Parse UPI Transaction"
      description="Parse a GPay, SuperMoney, PhonePe, or Bank SMS notification locally, or log a missing transaction manually."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Mode Switcher */}
        <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('parse');
              setParseError(null);
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              mode === 'parse'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Parse Notification Text
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('manual');
              setParseError(null);
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              mode === 'manual'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Log Manually
          </button>
        </div>

        {mode === 'parse' ? (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="notif-raw-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Notification or Bank SMS text
              </label>
              <textarea
                id="notif-raw-input"
                rows={3}
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  setParseError(null);
                }}
                placeholder="Paste a GPay, SuperMoney, PhonePe, or UPI bank SMS notification..."
                className="w-full p-3 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 mr-1">
                <Sparkles className="w-3 h-3 text-teal-700 dark:text-teal-400" />
                <span>Sample notifications:</span>
              </span>
              {SAMPLE_NOTIFICATIONS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setRawText(s.text);
                    setParseError(null);
                    setDuplicateWarning(null);
                    const res = parseUpiNotification(s.text, s.app);
                    if (res.success && res.transaction) setDraft(res.transaction);
                  }}
                  className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-300"
                >
                  {s.label}
                </button>
              ))}
            </div>

            <Button size="sm" variant="secondary" onClick={handleParse}>
              Extract Transaction Fields
            </Button>

            {parseError && (
              <div className="flex items-center gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-lg px-3 py-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{parseError}</span>
              </div>
            )}

            {duplicateWarning && (
              <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-lg px-3 py-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{duplicateWarning}</span>
              </div>
            )}

            {/* Parsed Preview & Correction Form (TRK-015) */}
            {draft && (
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50 dark:bg-slate-950 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>Review &amp; Confirm Extracted Details</span>
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                    Confidence: {draft.confidence}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">App Source</label>
                    <select
                      value={draft.appSource}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          appSource: e.target.value as PaymentAppSource,
                          userCorrected: true,
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      {APPS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Direction</label>
                    <select
                      value={draft.direction}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          direction: e.target.value as TransactionDirection,
                          userCorrected: true,
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="sent">Sent (Outgoing)</option>
                      <option value="received">Received (Incoming)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Amount ({formatINR(draft.amount)})
                    </label>
                    <input
                      type="number"
                      value={draft.amount}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          amount: Number(e.target.value),
                          userCorrected: true,
                        })
                      }
                      className="w-full h-9 px-2.5 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Status</label>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          status: e.target.value as TransactionStatus,
                          userCorrected: true,
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="success">Successful</option>
                      <option value="pending">Pending</option>
                      <option value="failed">Failed</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Counterparty / UPI ID
                    </label>
                    <input
                      type="text"
                      value={draft.counterparty}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          counterparty: e.target.value,
                          userCorrected: true,
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Reference / UTR
                    </label>
                    <input
                      type="text"
                      value={draft.referenceId}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          referenceId: e.target.value,
                          userCorrected: true,
                        })
                      }
                      className="w-full h-9 px-2.5 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Button size="sm" onClick={handleConfirmDraft}>
                    Save Transaction to Ledger
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleManualSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Payment App
                </label>
                <select
                  value={manualApp}
                  onChange={(e) => setManualApp(e.target.value as PaymentAppSource)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {APPS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Direction
                </label>
                <select
                  value={manualDirection}
                  onChange={(e) =>
                    setManualDirection(e.target.value as TransactionDirection)
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="sent">Sent</option>
                  <option value="received">Received</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Amount (INR ₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={manualAmount}
                  onChange={(e) => setManualAmount(e.target.value)}
                  placeholder="e.g., 500"
                  className="w-full h-9 px-2.5 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <input
                  type="text"
                  value={manualCategory}
                  onChange={(e) => setManualCategory(e.target.value)}
                  placeholder="e.g., Groceries, Rent"
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Sender / Receiver Name or UPI ID
                </label>
                <input
                  type="text"
                  value={manualCounterparty}
                  onChange={(e) => setManualCounterparty(e.target.value)}
                  placeholder="e.g., FreshMart (freshmart@okicici)"
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  UTR / Reference ID (optional)
                </label>
                <input
                  type="text"
                  value={manualRef}
                  onChange={(e) => setManualRef(e.target.value)}
                  placeholder="12-digit UPI reference"
                  className="w-full h-9 px-2.5 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {parseError && (
              <div className="flex items-center gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-lg px-3 py-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{parseError}</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button type="submit" size="sm">
                Save Manual Transaction
              </Button>
            </div>
          </form>
        )}
      </div>
    </Dialog>
  );
}
