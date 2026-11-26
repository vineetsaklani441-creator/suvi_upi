import {
  Activity,
  LifeBuoy,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { NavTab } from '../../types/upi';

interface DesktopSidebarProps {
  activeTab: NavTab;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectTab: (tab: NavTab) => void;
  onOpenEmergencyMode: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof ShieldCheck }[] = [
  { id: 'protect', label: 'Protect', icon: ShieldCheck },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'safety', label: 'Safety', icon: Shield },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function DesktopSidebar({
  activeTab,
  collapsed,
  onToggleCollapse,
  onSelectTab,
  onOpenEmergencyMode,
}: DesktopSidebarProps) {
  return (
    <aside
      className={`hidden md:flex md:flex-col md:fixed md:inset-y-0 bg-white dark:bg-[#111620] border-r border-[#E7E5E0] dark:border-slate-800/80 z-30 transition-[width] duration-200 ease-out ${
        collapsed ? 'md:w-[72px]' : 'md:w-64'
      }`}
      aria-label="Primary Sidebar Navigation"
    >
      {/* Brand & Collapse Trigger */}
      <div
        className={`h-16 border-b border-[#EFECE6] dark:border-slate-800/80 flex items-center shrink-0 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectTab('protect')}
          title={collapsed ? 'UPI Shield — Protect' : undefined}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-lg min-h-[40px]"
        >
          <div className="w-9 h-9 rounded-lg bg-teal-700 dark:bg-teal-600 text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-display text-[15px] font-bold tracking-tight text-zinc-900 dark:text-slate-100 leading-none whitespace-nowrap">
                UPI Shield
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400 mt-1 leading-none whitespace-nowrap">
                Payment Safety Companion
              </div>
            </div>
          )}
        </button>

        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            aria-expanded={!collapsed}
            title="Collapse sidebar"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Expand trigger when collapsed */}
      {collapsed && (
        <div className="pt-3 px-2 flex justify-center">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            aria-expanded={!collapsed}
            title="Expand sidebar"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Primary Navigation Links */}
      <nav className="flex-1 px-2.5 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <div key={item.id} className="relative group">
              <button
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center ${
                  collapsed ? 'justify-center px-0' : 'gap-3 px-3.5'
                } min-h-[44px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  active
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/80 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-zinc-500 dark:text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                {!collapsed && <span>{item.label}</span>}
              </button>

              {collapsed && (
                <div
                  role="tooltip"
                  className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2.5 py-1.5 rounded-md bg-zinc-900 text-white dark:bg-slate-800 text-xs font-medium whitespace-nowrap shadow-md z-50"
                >
                  {item.label}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Emergency Mode Quick Anchor */}
      <div className="p-2.5 border-t border-[#EFECE6] dark:border-slate-800/80">
        {collapsed ? (
          <div className="relative group">
            <button
              type="button"
              onClick={onOpenEmergencyMode}
              aria-label="Emergency Mode"
              title="Emergency Mode (1930)"
              className="w-full min-h-[44px] rounded-lg flex items-center justify-center bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/40 dark:hover:bg-red-950/70 dark:text-red-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              <LifeBuoy className="w-4 h-4" aria-hidden="true" />
            </button>
            <div
              role="tooltip"
              className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2.5 py-1.5 rounded-md bg-zinc-900 text-white dark:bg-slate-800 text-xs font-medium whitespace-nowrap shadow-md z-50"
            >
              Emergency Mode
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenEmergencyMode}
            className="w-full text-left px-3.5 py-3 rounded-lg bg-[#FAF9F6] hover:bg-zinc-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-[#E7E5E0] dark:border-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-slate-100">
              <LifeBuoy className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
              <span>Emergency Mode</span>
            </div>
            <p className="text-[11px] text-zinc-600 dark:text-slate-400 mt-1 leading-snug">
              Already paid? Immediate 1930 helpline &amp; evidence checklist.
            </p>
          </button>
        )}
      </div>
    </aside>
  );
}
