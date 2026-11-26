import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const Icon = toast.tone === 'info' ? Info : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 text-xs font-medium border border-slate-800 dark:border-slate-200"
    >
      <Icon className="w-4 h-4 text-teal-400 dark:text-teal-600 shrink-0" aria-hidden="true" />
      <span className="flex-1">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="p-1 rounded hover:bg-white/10 dark:hover:bg-black/10"
        aria-label="Dismiss notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
