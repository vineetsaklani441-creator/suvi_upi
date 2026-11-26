import {
  ChevronRight,
  Lock,
  Monitor,
  Moon,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { PageHeader } from '../../components/ui/PageHeader';
import { SIMULATED_RECEIVER_REGISTRY } from '../../data/receivers';
import { DEFAULT_PERSONAL_PROFILE } from '../../data/seedActivity';
import { getBridgeEnvironment } from '../../services/androidBridge';
import { formatINR } from '../../services/riskEngine';
import { SettingsSubRoute } from '../../services/router';
import {
  ActivityRecord,
  PersonalSafetyProfile,
  ThemePreference,
  UserSettings,
} from '../../types/upi';

interface SettingsPageProps {
  subRoute: SettingsSubRoute;
  settings: UserSettings;
  profile: PersonalSafetyProfile;
  records: ActivityRecord[];
  onNavigate: (path: string) => void;
  onUpdateSettings: (next: UserSettings) => void;
  onUpdateProfile: (next: PersonalSafetyProfile) => void;
  onClearAllData: () => void;
  onRestoreDemoExamples: () => void;
}

const APP_VERSION = '1.2.0';

export function SettingsPage({
  subRoute,
  settings,
  profile,
  records,
  onNavigate,
  onUpdateSettings,
  onUpdateProfile,
  onClearAllData,
  onRestoreDemoExamples,
}: SettingsPageProps) {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [newReceiver, setNewReceiver] = useState('');
  const [receiverLookup, setReceiverLookup] = useState('');

  const bridgeEnv = useMemo(() => getBridgeEnvironment(), []);

  const togglePref = (
    key:
      | 'showNumericScore'
      | 'showDemoShortcuts'
      | 'compactActivityView'
      | 'safetyReminders'
      | 'notificationTrackingEnabled'
  ) => {
    onUpdateSettings({ ...settings, [key]: !settings[key] });
  };

  const handleAddFamiliar = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newReceiver.trim();
    if (!trimmed) return;
    if (
      profile.familiarReceivers.some(
        (r) => r.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setNewReceiver('');
      return;
    }
    onUpdateProfile({
      ...profile,
      familiarReceivers: [...profile.familiarReceivers, trimmed],
    });
    setNewReceiver('');
  };

  const handleRemoveFamiliar = (id: string) => {
    onUpdateProfile({
      ...profile,
      familiarReceivers: profile.familiarReceivers.filter((r) => r !== id),
    });
  };

  const lookupResult = useMemo(() => {
    const q = receiverLookup.trim().toLowerCase();
    if (!q) return null;
    const isFamiliar = profile.familiarReceivers.some((r) => r.toLowerCase() === q);
    const registry = SIMULATED_RECEIVER_REGISTRY.find((r) => r.id.toLowerCase() === q);
    const localChecks = records.filter((rec) => rec.receiverId.toLowerCase() === q);
    const highRiskChecks = localChecks.filter((rec) => rec.tier === 'high').length;

    return {
      id: receiverLookup.trim(),
      isFamiliar,
      registry,
      localChecksCount: localChecks.length,
      highRiskChecks,
    };
  }, [receiverLookup, profile.familiarReceivers, records]);

  // SUB-ROUTE: /settings/permissions
  if (subRoute === 'permissions') {
    return (
      <div className="space-y-6 max-w-3xl">
        <PageHeader
          title="Notification Monitoring & Permissions"
          subtitle="Manage payment notification capture, supported UPI apps, and Android notification access setup."
          backLabel="Back to Settings"
          onBack={() => onNavigate('/settings')}
        />

        <section className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-start gap-3">
            <Smartphone className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="text-sm font-bold text-zinc-900 dark:text-slate-100">
                Current Environment:{' '}
                {bridgeEnv.isCapacitorNative ? 'Android Native App' : 'Web Browser Preview'}
              </div>
              <p className="text-xs text-zinc-600 dark:text-slate-400 leading-relaxed">
                {bridgeEnv.statusDescription}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#EFECE6] dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-zinc-900 dark:text-slate-100">
                Enable local notification parsing &amp; capture
              </div>
              <p className="text-xs text-zinc-600 dark:text-slate-400 mt-0.5">
                When disabled, manual paste-parsing is paused and background listener hooks stay inactive.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.notificationTrackingEnabled}
              onClick={() => togglePref('notificationTrackingEnabled')}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                settings.notificationTrackingEnabled
                  ? 'bg-teal-700 dark:bg-teal-600'
                  : 'bg-zinc-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  settings.notificationTrackingEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </section>

        <section className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-zinc-900 dark:text-slate-100">
            Supported Payment Apps &amp; Filter Scope
          </h2>
          <p className="text-xs text-zinc-600 dark:text-slate-400 leading-relaxed">
            UPI Shield parses payment notifications from <strong>Google Pay (GPay)</strong>,{' '}
            <strong>SuperMoney</strong>, <strong>PhonePe</strong>, <strong>Paytm</strong>, and{' '}
            <strong>BHIM / Bank UPI SMS alerts</strong>. Personal messages, OTP SMS, and unrelated app notifications are ignored.
          </p>
          <div className="pt-2 space-y-2 text-xs text-zinc-700 dark:text-slate-300">
            <div className="font-semibold text-zinc-900 dark:text-slate-100">
              How to grant or revoke Android Notification Access:
            </div>
            <ol className="list-decimal pl-5 space-y-1">
              <li>Open Android <strong>Settings &rarr; Apps &rarr; Special app access &rarr; Notification access</strong>.</li>
              <li>Select <strong>UPI Shield</strong> to allow or turn off notification reading anytime.</li>
              <li>Revoking permission immediately stops all background notification capture.</li>
            </ol>
          </div>
        </section>
      </div>
    );
  }

  // SUB-ROUTE: /settings/privacy
  if (subRoute === 'privacy') {
    return (
      <div className="space-y-6 max-w-3xl">
        <PageHeader
          title="Privacy & Data Controls"
          subtitle="Understand what data UPI Shield stores locally, adjust retention, or clear your local history."
          backLabel="Back to Settings"
          onBack={() => onNavigate('/settings')}
        />

        <section className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs text-zinc-700 dark:text-slate-300 leading-relaxed">
          <div className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-slate-100">
            <Lock className="w-4 h-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>Data Collection &amp; Storage Policy</span>
          </div>
          <p>
            <strong>What is stored:</strong> Only the payment transactions you parse or manually log, saved risk/message/QR assessments, your personal baseline limits, and UI preferences.
          </p>
          <p>
            <strong>Where it is stored:</strong> Strictly inside your browser&rsquo;s{' '}
            <code className="font-mono">localStorage</code> in web mode. UPI Shield does not transmit your records to an external backend server and does not claim hardware-level encryption for browser <code className="font-mono">localStorage</code>.
          </p>
          <p>
            <strong>Never collected:</strong> UPI Shield never asks for, reads, or stores UPI PINs, banking OTPs, card CVVs, or net-banking passwords.
          </p>
        </section>

        <section className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
              <div className="text-sm font-semibold text-zinc-900 dark:text-slate-100">
                Local Transaction Retention
              </div>
              <div className="text-zinc-500 dark:text-slate-400 mt-0.5">
                Transactions older than this window are automatically pruned when loading the app.
              </div>
            </div>
            <select
              value={settings.retentionDays}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  retentionDays: Number(e.target.value) as UserSettings['retentionDays'],
                })
              }
              aria-label="Local data retention period"
              className="h-9 px-3 rounded-lg border border-zinc-300 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 text-zinc-900 dark:text-slate-100 font-medium"
            >
              <option value={30}>Keep 30 days</option>
              <option value={90}>Keep 90 days</option>
              <option value={365}>Keep 1 year</option>
              <option value={0}>Keep indefinitely</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#EFECE6] dark:border-slate-800">
            <Button variant="secondary" size="sm" onClick={onRestoreDemoExamples}>
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restore Demo Data</span>
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setConfirmClearOpen(true)}
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear All Local Data</span>
            </Button>
          </div>
        </section>

        <Dialog
          open={confirmClearOpen}
          onClose={() => setConfirmClearOpen(false)}
          title="Clear all saved activity and preferences?"
          description="This will remove all locally stored transactions, safety checks, and reset your profile and display settings to defaults."
        >
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setConfirmClearOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                onClearAllData();
                setConfirmClearOpen(false);
              }}
            >
              Clear All Data
            </Button>
          </div>
        </Dialog>
      </div>
    );
  }

  // MAIN SETTINGS OVERVIEW (/settings)
  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Settings"
        subtitle="Manage notification permissions, privacy & retention, personal baseline rules, and appearance."
      />

      {/* Quick Settings Navigation Rows */}
      <section className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-[#EFECE6] dark:divide-slate-800">
        <button
          type="button"
          onClick={() => onNavigate('/settings/permissions')}
          className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FAF9F6] dark:hover:bg-slate-800/40 transition-colors"
        >
          <div>
            <div className="text-sm font-bold text-zinc-900 dark:text-slate-100">
              Notification Monitoring &amp; Permissions
            </div>
            <p className="text-xs text-zinc-600 dark:text-slate-400 mt-0.5">
              {bridgeEnv.isCapacitorNative
                ? bridgeEnv.notificationListenerAvailable
                  ? 'Android listener active · Manage apps'
                  : 'Permission required · Setup guide'
                : 'Browser mode · Supported apps & Android setup guide'}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/settings/privacy')}
          className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FAF9F6] dark:hover:bg-slate-800/40 transition-colors"
        >
          <div>
            <div className="text-sm font-bold text-zinc-900 dark:text-slate-100">
              Privacy, Retention &amp; Data Controls
            </div>
            <p className="text-xs text-zinc-600 dark:text-slate-400 mt-0.5">
              Retention:{' '}
              {settings.retentionDays === 0
                ? 'Indefinite'
                : `${settings.retentionDays} days`}{' '}
              · Clear or restore local records
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
        </button>
      </section>

      {/* Appearance */}
      <section className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="font-display text-base font-bold text-zinc-900 dark:text-slate-100">
            Appearance
          </h2>
          <p className="text-xs text-zinc-600 dark:text-slate-400 mt-0.5">
            Warm off-white light mode is the default. Choose your preferred theme.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {(
            [
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'system', label: 'System', icon: Monitor },
            ] as { id: ThemePreference; label: string; icon: typeof Sun }[]
          ).map((opt) => {
            const Icon = opt.icon;
            const active = settings.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: opt.id })}
                className={`p-3 rounded-lg border flex flex-col items-center justify-center gap-1.5 text-xs font-semibold transition-colors min-h-[64px] ${
                  active
                    ? 'bg-teal-50 border-teal-500 text-teal-900 dark:bg-teal-950/60 dark:border-teal-500 dark:text-teal-200'
                    : 'bg-[#FAF9F6] border-[#E7E5E0] text-zinc-700 hover:border-zinc-300 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Personal Safety Profile */}
      <section className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-900 dark:text-slate-100">
              Personal Safety Profile
            </h2>
            <p className="text-xs text-zinc-600 dark:text-slate-400 mt-0.5">
              Used by the payment risk engine to detect unusual amounts, late-night requests, and familiar contacts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateProfile(DEFAULT_PERSONAL_PROFILE)}
            className="text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-slate-100 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Reset baseline</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label
              htmlFor="prof-min"
              className="block font-semibold text-zinc-700 dark:text-slate-300 mb-1"
            >
              Typical Min Amount ({formatINR(profile.typicalMin)})
            </label>
            <input
              id="prof-min"
              type="number"
              min={1}
              value={profile.typicalMin}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  typicalMin: Math.max(1, Number(e.target.value) || 0),
                })
              }
              className="w-full h-9 px-3 font-mono rounded-lg border border-zinc-300 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="prof-max"
              className="block font-semibold text-zinc-700 dark:text-slate-300 mb-1"
            >
              Typical Max Amount ({formatINR(profile.typicalMax)})
            </label>
            <input
              id="prof-max"
              type="number"
              min={100}
              value={profile.typicalMax}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  typicalMax: Math.max(100, Number(e.target.value) || 5000),
                })
              }
              className="w-full h-9 px-3 font-mono rounded-lg border border-zinc-300 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="prof-start"
              className="block font-semibold text-zinc-700 dark:text-slate-300 mb-1"
            >
              Usual Active Start Hour (0–23)
            </label>
            <input
              id="prof-start"
              type="number"
              min={0}
              max={23}
              value={profile.usualStartHour}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  usualStartHour: Math.min(23, Math.max(0, Number(e.target.value) || 0)),
                })
              }
              className="w-full h-9 px-3 font-mono rounded-lg border border-zinc-300 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="prof-end"
              className="block font-semibold text-zinc-700 dark:text-slate-300 mb-1"
            >
              Usual Active End Hour (0–23)
            </label>
            <input
              id="prof-end"
              type="number"
              min={0}
              max={23}
              value={profile.usualEndHour}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  usualEndHour: Math.min(23, Math.max(0, Number(e.target.value) || 22)),
                })
              }
              className="w-full h-9 px-3 font-mono rounded-lg border border-zinc-300 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Trusted Familiar Receivers */}
        <div className="pt-3 border-t border-[#EFECE6] dark:border-slate-800 space-y-3">
          <div>
            <div className="text-xs font-semibold text-zinc-800 dark:text-slate-200">
              Trusted Familiar Receivers ({profile.familiarReceivers.length})
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-slate-400">
              UPI IDs you recognize from your own usage history.
            </p>
          </div>

          <form onSubmit={handleAddFamiliar} className="flex gap-2">
            <input
              type="text"
              value={newReceiver}
              onChange={(e) => setNewReceiver(e.target.value)}
              placeholder="Add trusted UPI ID (e.g., friend@okaxis)"
              className="flex-1 h-9 px-3 text-xs font-mono rounded-lg border border-zinc-300 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
            />
            <Button type="submit" size="sm" variant="secondary">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </Button>
          </form>

          {profile.familiarReceivers.length > 0 && (
            <div className="divide-y divide-[#EFECE6] dark:divide-slate-800 border border-[#E7E5E0] dark:border-slate-800 rounded-lg">
              {profile.familiarReceivers.map((id) => (
                <div
                  key={id}
                  className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-mono text-zinc-800 dark:text-slate-200 truncate">
                    {id}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFamiliar(id)}
                    aria-label={`Remove ${id}`}
                    className="text-zinc-400 hover:text-red-600 dark:hover:text-red-400 p-1"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Receiver Intelligence Lookup */}
        <div className="pt-3 border-t border-[#EFECE6] dark:border-slate-800 space-y-2.5">
          <div className="text-xs font-semibold text-zinc-800 dark:text-slate-200">
            Receiver Lookup (Local History &amp; Demo Dataset)
          </div>
          <input
            type="text"
            value={receiverLookup}
            onChange={(e) => setReceiverLookup(e.target.value)}
            list="settings-demo-receivers"
            placeholder="Check a UPI ID against local history & demo dataset..."
            className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-zinc-300 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 text-zinc-900 dark:text-slate-100"
          />
          <datalist id="settings-demo-receivers">
            {SIMULATED_RECEIVER_REGISTRY.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </datalist>

          {lookupResult && (
            <div className="p-3 rounded-lg bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 text-xs space-y-1">
              <div className="font-mono font-semibold text-zinc-900 dark:text-slate-100">
                {lookupResult.id}
              </div>
              <div className="text-zinc-600 dark:text-slate-400">
                Familiar list:{' '}
                <strong className="text-zinc-900 dark:text-slate-100">
                  {lookupResult.isFamiliar ? 'Yes (Added by you)' : 'Not listed'}
                </strong>{' '}
                · Local checks: <span className="font-mono">{lookupResult.localChecksCount}</span>
                {lookupResult.highRiskChecks > 0
                  ? ` (${lookupResult.highRiskChecks} high-risk)`
                  : ''}
              </div>
              {lookupResult.registry && (
                <div className="text-amber-700 dark:text-amber-400">
                  Simulated demo dataset: {lookupResult.registry.simulatedReports} demo reports —{' '}
                  {lookupResult.registry.note}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Display Preferences */}
      <section className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFECE6] dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-zinc-900 dark:text-slate-100">
            Display Preferences
          </h2>
        </div>

        <div className="divide-y divide-[#EFECE6] dark:divide-slate-800/80">
          {(
            [
              {
                key: 'showNumericScore',
                title: 'Show simulated score alongside risk labels',
                desc: 'Displays the heuristic 0–100 index next to Low, Moderate, or High Risk Signals.',
              },
              {
                key: 'showDemoShortcuts',
                title: 'Show simulated example shortcuts on Protect home',
                desc: 'Displays quick-fill sample scenarios so you can test the payment checker rapidly.',
              },
              {
                key: 'compactActivityView',
                title: 'Compact activity list rows',
                desc: 'Reduces vertical spacing between transaction and check rows.',
              },
            ] as {
              key: 'showNumericScore' | 'showDemoShortcuts' | 'compactActivityView';
              title: string;
              desc: string;
            }[]
          ).map((pref) => {
            const enabled = settings[pref.key];
            return (
              <div
                key={pref.key}
                className="px-5 py-4 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-slate-100">
                    {pref.title}
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-slate-400 mt-0.5">
                    {pref.desc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => togglePref(pref.key)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                    enabled ? 'bg-teal-700 dark:bg-teal-600' : 'bg-zinc-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* About UPI Shield */}
      <section className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-2 text-xs text-zinc-600 dark:text-slate-400 leading-relaxed">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-slate-100">
            <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>About UPI Shield</span>
          </div>
          <span className="font-mono text-[11px] text-zinc-500 dark:text-slate-400">
            Version {APP_VERSION}
          </span>
        </div>
        <p>
          UPI Shield is an independent payment safety companion. All risk scoring, message analysis, QR decoding, and notification parsing run locally on this device using transparent heuristic rules. UPI Shield does not connect to banks, NPCI, live UPI rails, or external ML servers, and never collects UPI PINs, OTPs, CVVs, or banking passwords.
        </p>
      </section>
    </div>
  );
}
