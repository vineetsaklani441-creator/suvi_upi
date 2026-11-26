import { ChevronRight } from 'lucide-react';
import { formatINR } from '../../services/riskEngine';
import { CapturedTransaction } from '../../types/upi';

interface TransactionItemProps {
  transaction: CapturedTransaction;
  compact?: boolean;
  onSelect: (tx: CapturedTransaction) => void;
}

export function getTransactionOriginLabel(tx: CapturedTransaction): string {
  if (tx.isDemoSeed) return 'Demo sample';
  if (tx.appSource === 'Manual Entry' || tx.userCorrected) return 'User-entered';
  return 'Parsed notification';
}

export function TransactionItem({
  transaction,
  compact = false,
  onSelect,
}: TransactionItemProps) {
  const originLabel = getTransactionOriginLabel(transaction);
  const timeStr = new Date(transaction.timestamp).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const isIncomplete =
    transaction.needsConfirmation ||
    !transaction.referenceId ||
    transaction.referenceId === 'Not captured';

  return (
    <button
      type="button"
      onClick={() => onSelect(transaction)}
      className={`w-full text-left px-4 sm:px-5 ${
        compact ? 'py-2.5' : 'py-3.5'
      } hover:bg-[#FAF9F6] dark:hover:bg-slate-800/40 transition-colors flex items-center justify-between gap-3 min-h-[56px]`}
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
          <span className="font-semibold text-zinc-900 dark:text-slate-100 truncate">
            {transaction.counterparty}
          </span>
          {transaction.needsConfirmation && (
            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
              · Confirm details
            </span>
          )}
        </div>

        <div className="text-xs text-zinc-500 dark:text-slate-400 truncate">
          <span>{transaction.appSource}</span>
          <span aria-hidden="true"> · </span>
          <span>{timeStr}</span>
          <span aria-hidden="true"> · </span>
          <span>{originLabel}</span>
          {isIncomplete && !transaction.needsConfirmation && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="text-amber-700 dark:text-amber-400">Missing UTR</span>
            </>
          )}
          {transaction.referenceId && transaction.referenceId !== 'Not captured' && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="font-mono">Ref {transaction.referenceId}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <div className="text-right">
          <div
            className={`font-mono text-sm font-bold tabular-nums ${
              transaction.status === 'failed'
                ? 'text-red-600 dark:text-red-400 line-through'
                : transaction.direction === 'received'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-zinc-900 dark:text-slate-100'
            }`}
          >
            {transaction.direction === 'received' ? '+' : '−'}
            {formatINR(transaction.amount)}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-slate-400 capitalize">
            {transaction.direction} · {transaction.status}
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-zinc-400 dark:text-slate-500" aria-hidden="true" />
      </div>
    </button>
  );
}
