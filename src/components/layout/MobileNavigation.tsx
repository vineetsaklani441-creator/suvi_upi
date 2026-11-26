import { Activity, Settings, Shield, ShieldCheck } from 'lucide-react';
import { NavTab } from '../../types/upi';

interface MobileNavigationProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

const MOBILE_NAV_ITEMS: { id: NavTab; label: string; icon: typeof ShieldCheck }[] = [
  { id: 'protect', label: 'Protect', icon: ShieldCheck },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'safety', label: 'Safety', icon: Shield },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function MobileNavigation({
  activeTab,
  onSelectTab,
}: MobileNavigationProps) {
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#111620]/95 backdrop-blur-md border-t border-[#E7E5E0] dark:border-slate-800 pb-safe"
      aria-label="Mobile Navigation"
    >
      <div className="grid grid-cols-4 h-16">
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 ${
                active
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
