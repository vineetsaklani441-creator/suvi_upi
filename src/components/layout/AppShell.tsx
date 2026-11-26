import {
  ArrowLeft,
  Bell,
  LifeBuoy,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';
import { NavTab } from '../../types/upi';
import { AlertItem, SafetyAlert } from '../ui/AlertItem';
import { Drawer } from '../ui/Drawer';
import { DesktopSidebar } from './DesktopSidebar';
import { MobileNavigation } from './MobileNavigation';

interface AppShellProps {
  activeTab: NavTab;
  pageLabel: string;
  canGoBack?: boolean;
  onGoBack?: () => void;
  alerts: SafetyAlert[];
  onSelectTab: (tab: NavTab) => void;
  onOpenSettings: () => void;
  onOpenEmergencyMode: () => void;
  children: ReactNode;
}

const SIDEBAR_STORAGE_KEY = 'upi_shield_sidebar_collapsed';

export function AppShell({
  activeTab,
  pageLabel,
  canGoBack = false,
  onGoBack,
  alerts,
  onSelectTab,
  onOpenSettings,
  onOpenEmergencyMode,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [alertsOpen, setAlertsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsed));
    } catch {
      // Ignore storage errors
    }
  }, [sidebarCollapsed]);

  const urgentCount = alerts.filter((a) => a.severity !== 'info').length;

  return (
    <div className="min-h-screen flex bg-[#FAF9F6] dark:bg-[#0C0F14] text-zinc-900 dark:text-slate-100">
      <DesktopSidebar
        activeTab={activeTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onSelectTab={onSelectTab}
        onOpenEmergencyMode={onOpenEmergencyMode}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ease-out ${
          sidebarCollapsed ? 'md:pl-[72px]' : 'md:pl-64'
        }`}
      >
        {/* Clean Single-Row Top Bar */}
        <header className="sticky top-0 z-20 h-14 md:h-16 bg-[#FAF9F6]/90 dark:bg-[#0C0F14]/90 backdrop-blur-md border-b border-[#E7E5E0] dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {canGoBack && onGoBack ? (
              <button
                type="button"
                onClick={onGoBack}
                aria-label="Go back"
                className="w-9 h-9 rounded-lg border border-[#E7E5E0] dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-zinc-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectTab('protect')}
                className="md:hidden w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0"
                aria-label="Go to Protect home"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            <span className="font-display text-sm sm:text-base font-bold text-zinc-900 dark:text-slate-100 truncate">
              {!canGoBack && <span className="md:hidden">UPI Shield · </span>}
              {pageLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAlertsOpen(true)}
              aria-label={`Safety alerts (${alerts.length})`}
              className="relative h-9 w-9 rounded-lg border border-[#E7E5E0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-zinc-50 dark:hover:bg-slate-800 text-zinc-700 dark:text-slate-200 flex items-center justify-center transition-colors"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {urgentCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                  {urgentCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              className="hidden sm:flex h-9 w-9 rounded-lg border border-[#E7E5E0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-zinc-50 dark:hover:bg-slate-800 text-zinc-700 dark:text-slate-200 items-center justify-center transition-colors"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenEmergencyMode}
              className="h-9 px-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-xs font-semibold text-red-800 dark:text-red-300 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <LifeBuoy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Emergency</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 md:pb-12">
          {children}
        </main>
      </div>

      <MobileNavigation activeTab={activeTab} onSelectTab={onSelectTab} />

      {/* Functional Safety Alerts & Notifications Drawer */}
      <Drawer
        open={alertsOpen}
        onClose={() => setAlertsOpen(false)}
        title="Safety Alerts & Reminders"
        subtitle="Derived from your saved checks, parsed entries, and monitoring status"
      >
        {alerts.length === 0 ? (
          <div className="p-6 text-center text-xs text-zinc-500 dark:text-slate-400">
            No active safety alerts or unconfirmed entries right now.
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-[#E7E5E0] dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-[#EFECE6] dark:divide-slate-800">
            {alerts.map((alert) => (
              <AlertItem
                key={alert.id}
                alert={{
                  ...alert,
                  onAction: () => {
                    setAlertsOpen(false);
                    alert.onAction();
                  },
                }}
              />
            ))}
          </div>
        )}
      </Drawer>
    </div>
  );
}
