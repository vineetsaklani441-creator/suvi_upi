import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { SafetyAlert } from './components/ui/AlertItem';
import { Toast, ToastMessage } from './components/ui/Toast';
import { DEFAULT_PERSONAL_PROFILE } from './data/seedActivity';
import { ActivityPage } from './features/activity/ActivityPage';
import { TransactionCaptureDialog } from './features/activity/TransactionCaptureDialog';
import { PaymentCheckerWizard } from './features/protect/PaymentCheckerWizard';
import { ProtectHome } from './features/protect/ProtectHome';
import { SafetyCenterPage } from './features/safety-center/SafetyCenterPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { getBridgeEnvironment } from './services/androidBridge';
import { formatINR } from './services/riskEngine';
import { getTabDefaultPath, ParsedRoute, useAppRouter } from './services/router';
import {
  clearAllLocalData,
  DEFAULT_SETTINGS,
  loadActivityRecords,
  loadCapturedTransactions,
  loadPersonalProfile,
  loadSettings,
  resetToDemoData,
  saveActivityRecords,
  saveCapturedTransactions,
  savePersonalProfile,
  saveSettings,
} from './services/storage';
import {
  ActivityRecord,
  CapturedTransaction,
  NavTab,
  PaymentCheckInput,
  PersonalSafetyProfile,
  ReviewStatus,
  UserSettings,
} from './types/upi';

function getPageMeta(route: ParsedRoute): {
  label: string;
  canGoBack: boolean;
  fallbackBackPath: string;
} {
  switch (route.tab) {
    case 'protect':
      if (route.sub === 'check_payment') {
        return {
          label: 'Check a Payment',
          canGoBack: true,
          fallbackBackPath: '/protect',
        };
      }
      return { label: 'Protect', canGoBack: false, fallbackBackPath: '/protect' };

    case 'activity':
      if (route.transactionId) {
        return {
          label: 'Activity Detail',
          canGoBack: true,
          fallbackBackPath: '/activity',
        };
      }
      return { label: 'Activity', canGoBack: false, fallbackBackPath: '/activity' };

    case 'safety':
      if (route.sub === 'shieldsense') {
        return {
          label: 'ShieldSense',
          canGoBack: true,
          fallbackBackPath: '/safety',
        };
      }
      if (route.sub === 'message_checker') {
        return {
          label: 'Message Analyzer',
          canGoBack: true,
          fallbackBackPath: '/safety',
        };
      }
      if (route.sub === 'qr_checker') {
        return {
          label: 'QR Safety Analyzer',
          canGoBack: true,
          fallbackBackPath: '/safety',
        };
      }
      if (route.sub === 'emergency') {
        return {
          label: 'Emergency Mode',
          canGoBack: true,
          fallbackBackPath: '/safety',
        };
      }
      if (route.sub === 'guides') {
        return {
          label: 'Scam Guides',
          canGoBack: true,
          fallbackBackPath: '/safety',
        };
      }
      return { label: 'Safety Center', canGoBack: false, fallbackBackPath: '/safety' };

    case 'settings':
      if (route.sub === 'permissions') {
        return {
          label: 'Permissions & Android Setup',
          canGoBack: true,
          fallbackBackPath: '/settings',
        };
      }
      if (route.sub === 'privacy') {
        return {
          label: 'Data & Privacy',
          canGoBack: true,
          fallbackBackPath: '/settings',
        };
      }
      return { label: 'Settings', canGoBack: false, fallbackBackPath: '/settings' };
  }
}

export default function App() {
  const { route, navigate, goBack } = useAppRouter();
  const [prefillPaymentInput, setPrefillPaymentInput] = useState<
    PaymentCheckInput | undefined
  >(undefined);

  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [personalProfile, setPersonalProfile] = useState<PersonalSafetyProfile>(() =>
    loadPersonalProfile()
  );
  const [records, setRecords] = useState<ActivityRecord[]>(() =>
    loadActivityRecords()
  );
  const [transactions, setTransactions] = useState<CapturedTransaction[]>(() =>
    loadCapturedTransactions(loadSettings().retentionDays)
  );

  const [captureDialogOpen, setCaptureDialogOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const bridgeEnv = useMemo(() => getBridgeEnvironment(), []);

  // Sync light/dark/system theme cleanly onto <html>
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark = window.matchMedia(
        '(prefers-color-scheme: dark)'
      ).matches;
      const shouldBeDark =
        settings.theme === 'dark' ||
        (settings.theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [settings.theme]);

  // Persist local state
  useEffect(() => {
    saveActivityRecords(records);
  }, [records]);

  useEffect(() => {
    saveCapturedTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    savePersonalProfile(personalProfile);
  }, [personalProfile]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const showToast = (text: string, tone: 'success' | 'info' = 'success') => {
    const id = String(Date.now());
    setToast({ id, text, tone });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3400);
  };

  const alerts: SafetyAlert[] = useMemo(() => {
    const list: SafetyAlert[] = [];

    const highRiskPending = records.filter(
      (r) => r.tier === 'high' && r.reviewStatus === 'Needs Review'
    );
    highRiskPending.slice(0, 2).forEach((rec) => {
      list.push({
        id: `alert-rec-${rec.id}`,
        severity: 'high',
        title: `${rec.statusLabel}: ${rec.receiverId}`,
        summary: rec.shortReason,
        actionLabel: 'Review check',
        onAction: () => navigate(`/activity/${encodeURIComponent(rec.id)}`),
      });
    });

    const unconfirmedTxs = transactions.filter((t) => t.needsConfirmation);
    if (unconfirmedTxs.length > 0) {
      const first = unconfirmedTxs[0];
      list.push({
        id: `alert-tx-${first.id}`,
        severity: 'moderate',
        title:
          unconfirmedTxs.length === 1
            ? `Unconfirmed notification (${first.amount !== null ? formatINR(first.amount) : 'Amount missing'})`
            : `${unconfirmedTxs.length} transactions have incomplete parsed details`,
        summary:
          'Some fields could not be read reliably. Verify the merchant or amount before relying on this entry.',
        actionLabel: 'Confirm details',
        onAction: () => navigate(`/activity/${encodeURIComponent(first.id)}`),
      });
    }

    if (bridgeEnv.isCapacitorNative && !bridgeEnv.notificationListenerAvailable) {
      list.push({
        id: 'alert-android-perm',
        severity: 'info',
        title: 'Android notification listener not active',
        summary:
          'Grant Notification Access in Android setup so supported UPI alerts can be parsed locally.',
        actionLabel: 'Setup',
        onAction: () => navigate('/settings/permissions'),
      });
    } else if (!settings.notificationTrackingEnabled) {
      list.push({
        id: 'alert-tracking-paused',
        severity: 'info',
        title: 'Notification tracking is paused',
        summary:
          'Automatic parsing is turned off in Settings. You can still test notifications manually or check any payment.',
        actionLabel: 'Settings',
        onAction: () => navigate('/settings/permissions'),
      });
    }

    return list;
  }, [records, transactions, bridgeEnv, settings.notificationTrackingEnabled, navigate]);

  const pageMeta = getPageMeta(route);

  const handleSelectTab = (tab: NavTab) => {
    navigate(getTabDefaultPath(tab));
  };

  const handleStartPaymentCheck = (preset?: PaymentCheckInput) => {
    setPrefillPaymentInput(preset);
    navigate('/protect/check-payment');
  };

  const handleSaveRecord = (record: ActivityRecord) => {
    setRecords((prev) => [record, ...prev]);
    showToast('Assessment saved to Activity.');
  };

  const handleSaveTransaction = (
    tx: CapturedTransaction
  ): { saved: boolean; duplicate?: boolean } => {
    const isDuplicate = transactions.some((existing) => existing.dedupKey === tx.dedupKey);
    if (isDuplicate) {
      return { saved: false, duplicate: true };
    }
    setTransactions((prev) => [tx, ...prev]);
    showToast('Transaction added to local ledger.');
    return { saved: true };
  };

  const handleUpdateTransaction = (updated: CapturedTransaction) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === updated.id ? updated : tx))
    );
    showToast('Transaction details updated.', 'info');
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
    showToast('Transaction deleted from local ledger.', 'info');
  };

  const handleViewTransaction = (tx: CapturedTransaction) => {
    navigate(`/activity/${encodeURIComponent(tx.id)}`);
  };

  const handleUpdateReviewStatus = (id: string, status: ReviewStatus) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, reviewStatus: status } : r))
    );
    showToast(`Marked as ${status}.`, 'info');
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    showToast('Assessment removed from local history.', 'info');
  };

  const handleClearAllData = () => {
    clearAllLocalData();
    setRecords([]);
    setTransactions([]);
    setPersonalProfile(DEFAULT_PERSONAL_PROFILE);
    setSettings(DEFAULT_SETTINGS);
    showToast('All saved transactions, activity, and preferences cleared.', 'info');
  };

  const handleRestoreDemoExamples = () => {
    const restored = resetToDemoData();
    setRecords(restored.records);
    setTransactions(restored.transactions);
    setPersonalProfile(restored.profile);
    showToast('Demo transactions, checks, and baseline profile restored.');
  };

  return (
    <MotionConfig reducedMotion="user">
      <AppShell
        activeTab={route.tab}
        pageLabel={pageMeta.label}
        canGoBack={pageMeta.canGoBack}
        onGoBack={() => goBack(pageMeta.fallbackBackPath)}
        alerts={alerts}
        onSelectTab={handleSelectTab}
        onOpenSettings={() => navigate('/settings')}
        onOpenEmergencyMode={() => navigate('/safety/emergency')}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={route.path}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {route.tab === 'protect' && route.sub === 'home' && (
              <ProtectHome
                transactions={transactions}
                recentRecords={records}
                alerts={alerts}
                settings={settings}
                onStartPaymentCheck={handleStartPaymentCheck}
                onNavigate={navigate}
                onOpenCaptureModal={() => setCaptureDialogOpen(true)}
                onViewTransaction={handleViewTransaction}
              />
            )}

            {route.tab === 'protect' && route.sub === 'check_payment' && (
              <PaymentCheckerWizard
                initialInput={prefillPaymentInput}
                personalProfile={personalProfile}
                showNumericScore={settings.showNumericScore}
                onExit={() => navigate('/protect')}
                onSaveRecord={handleSaveRecord}
                onOpenEmergencyHelp={() => navigate('/safety/emergency')}
              />
            )}

            {route.tab === 'activity' && (
              <ActivityPage
                transactions={transactions}
                records={records}
                profile={personalProfile}
                settings={settings}
                routeTransactionId={route.transactionId}
                onNavigate={navigate}
                onUpdateReviewStatus={handleUpdateReviewStatus}
                onDeleteRecord={handleDeleteRecord}
                onUpdateTransaction={handleUpdateTransaction}
                onDeleteTransaction={handleDeleteTransaction}
                onOpenCaptureModal={() => setCaptureDialogOpen(true)}
                onRerunPaymentCheck={handleStartPaymentCheck}
                onStartNewCheck={() => handleStartPaymentCheck()}
              />
            )}

            {route.tab === 'safety' && (
              <SafetyCenterPage
                subRoute={route.sub}
                personalProfile={personalProfile}
                showNumericScore={settings.showNumericScore}
                onNavigate={navigate}
                onSaveRecord={handleSaveRecord}
              />
            )}

            {route.tab === 'settings' && (
              <SettingsPage
                subRoute={route.sub}
                settings={settings}
                profile={personalProfile}
                records={records}
                onNavigate={navigate}
                onUpdateSettings={setSettings}
                onUpdateProfile={setPersonalProfile}
                onClearAllData={handleClearAllData}
                onRestoreDemoExamples={handleRestoreDemoExamples}
              />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Add / Parse Notification Dialog */}
        <TransactionCaptureDialog
          open={captureDialogOpen}
          onClose={() => setCaptureDialogOpen(false)}
          existingTransactions={transactions}
          onSaveTransaction={handleSaveTransaction}
        />

        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </AppShell>
    </MotionConfig>
  );
}
