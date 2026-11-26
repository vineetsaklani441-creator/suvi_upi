import {
  CheckSquare,
  ExternalLink,
  LifeBuoy,
  PhoneCall,
  ShieldAlert,
  Square,
} from 'lucide-react';
import { useState } from 'react';

const EMERGENCY_CHECKLIST = [
  {
    id: 'emg_disconnect',
    label: 'Ended the suspicious call and uninstalled/closed any screen-sharing app (AnyDesk, TeamViewer, QuickSupport)',
  },
  {
    id: 'emg_freeze',
    label: 'Did not send any second "reversal" or "verification" payment',
  },
  {
    id: 'emg_evidence',
    label: 'Saved the 12-digit UTR / Transaction Reference ID, amount, timestamp, and chat screenshots',
  },
  {
    id: 'emg_bank',
    label: 'Notified my bank and UPI app support via their official app or card helpline',
  },
  {
    id: 'emg_1930',
    label: 'Called National Cyber Fraud Helpline 1930 or logged a complaint on cybercrime.gov.in',
  },
];

export function EmergencyGuidancePanel() {
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-5">
      <div className="bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/60 rounded-xl p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-red-800 dark:text-red-300">
          <LifeBuoy className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Suspected Payment Fraud — Immediate Steps (India)</span>
        </div>
        <p className="text-xs sm:text-sm text-red-900/90 dark:text-red-200/90 leading-relaxed">
          If you have already sent money to a suspected scammer or shared confidential credentials, reporting quickly helps banks trace or hold funds.
        </p>
      </div>

      {/* Primary Official Channels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <PhoneCall className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>National Cyber Fraud Helpline</span>
          </div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            1930
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Call 1930 promptly for financial cyber fraud reporting across India. Keep the transaction reference (UTR), amount, and time ready.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <ShieldAlert className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>National Cyber Crime Reporting Portal</span>
          </div>
          <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
            cybercrime.gov.in
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            File an official financial cyber fraud complaint online with screenshots and bank transaction details.
          </p>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400 pt-1"
          >
            <span>Open official portal</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Interactive Emergency Action Checklist (EMG-007) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            Emergency Response Checklist
          </h3>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {checkedIds.length} / {EMERGENCY_CHECKLIST.length} done
          </span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {EMERGENCY_CHECKLIST.map((item) => {
            const checked = checkedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className="w-full px-5 py-3 text-left flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                {checked ? (
                  <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <span
                  className={`text-xs sm:text-sm leading-snug ${
                    checked
                      ? 'line-through text-slate-500 dark:text-slate-500'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step-by-Step Practical Guidance */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
          Key Evidence &amp; Escalation Steps
        </h3>
        <ol className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
          <li className="flex items-start gap-2.5">
            <span className="font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums">
              01.
            </span>
            <span>
              <strong>Stop any further payments</strong> and disconnect any active phone call or screen-sharing app immediately.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums">
              02.
            </span>
            <span>
              <strong>Gather your 12-digit UTR / Reference ID:</strong> Find it inside your UPI app history or in your saved Activity Ledger.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums">
              03.
            </span>
            <span>
              <strong>Contact your bank directly</strong> using the official helpline on your debit/credit card or banking app.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums">
              04.
            </span>
            <span>
              <strong>File via 1930 and cybercrime.gov.in</strong> to obtain an official acknowledgement number.
            </span>
          </li>
        </ol>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Transparency notice: UPI Shield is an educational and pre-payment safety tool. It does not file complaints on your behalf, contact banks, or communicate with law enforcement systems.
      </p>
    </div>
  );
}
