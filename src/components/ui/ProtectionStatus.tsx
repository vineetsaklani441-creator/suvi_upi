import { AlertTriangle, CheckCircle2, ChevronRight, ShieldAlert, Smartphone } from 'lucide-react';
import { BridgeEnvironment } from '../../services/androidBridge';

interface ProtectionStatusProps {
  bridgeEnv: BridgeEnvironment;
  trackingEnabled: boolean;
  onConfigurePermissions: () => void;
  onCaptureNotification: () => void;
}

export function ProtectionStatus({
  bridgeEnv,
  trackingEnabled,
  onConfigurePermissions,
  onCaptureNotification,
}: ProtectionStatusProps) {
  let state: 'monitoring_enabled' | 'setup_incomplete' | 'permission_required' | 'browser_mode';
  if (!trackingEnabled) {
    state = 'setup_incomplete';
  } else if (bridgeEnv.isCapacitorNative) {
    state = bridgeEnv.notificationListenerAvailable
      ? 'monitoring_enabled'
      : 'permission_required';
  } else {
    state = 'browser_mode';
  }

  const config = {
    monitoring_enabled: {
      icon: CheckCircle2,
      tone: 'text-emerald-700 dark:text-emerald-400',
      label: 'Monitoring enabled',
      detail:
        'Supported payment notifications are monitored locally on this Android device.',
      cta: 'Manage permissions',
      onClick: onConfigurePermissions,
    },
    setup_incomplete: {
      icon: AlertTriangle,
      tone: 'text-amber-700 dark:text-amber-400',
      label: 'Setup incomplete',
      detail:
        'Notification capture is currently paused in Settings. Enable tracking or use manual checks anytime.',
      cta: 'Review settings',
      onClick: onConfigurePermissions,
    },
    permission_required: {
      icon: ShieldAlert,
      tone: 'text-red-700 dark:text-red-400',
      label: 'Permission required',
      detail:
        'Android Notification Access permission is needed before automatic payment capture can run.',
      cta: 'Grant permission',
      onClick: onConfigurePermissions,
    },
    browser_mode: {
      icon: Smartphone,
      tone: 'text-teal-700 dark:text-teal-400',
      label: 'Monitoring unavailable in browser · Manual tools active',
      detail:
        'Background notification listening requires the Android app. Pre-payment checks, QR/message scanners, and notification paste parsing work right here.',
      cta: 'Parse notification',
      onClick: onCaptureNotification,
    },
  }[state];

  const Icon = config.icon;

  return (
    <section
      aria-label="Protection status"
      className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3 min-w-0">
        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${config.tone}`} aria-hidden="true" />
        <div className="min-w-0 space-y-0.5">
          <div className={`text-xs font-bold ${config.tone}`}>{config.label}</div>
          <p className="text-xs text-zinc-600 dark:text-slate-400 leading-snug">
            {config.detail}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
        <button
          type="button"
          onClick={config.onClick}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400 whitespace-nowrap"
        >
          <span>{config.cta}</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
