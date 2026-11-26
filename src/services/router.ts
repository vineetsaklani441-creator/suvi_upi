import { useCallback, useEffect, useState } from 'react';
import { NavTab } from '../types/upi';

export type ProtectSubRoute = 'home' | 'check_payment';
export type SafetySubRoute =
  | 'hub'
  | 'shieldsense'
  | 'message_checker'
  | 'qr_checker'
  | 'emergency'
  | 'guides';
export type SettingsSubRoute = 'overview' | 'privacy' | 'permissions';

export type ParsedRoute =
  | { tab: 'protect'; sub: ProtectSubRoute; path: string }
  | { tab: 'activity'; transactionId: string | null; path: string }
  | { tab: 'safety'; sub: SafetySubRoute; path: string }
  | { tab: 'settings'; sub: SettingsSubRoute; path: string };

export function parsePathname(rawPathname: string): ParsedRoute {
  const clean = rawPathname.replace(/\/+$/, '') || '/protect';

  if (clean === '/' || clean === '/protect') {
    return { tab: 'protect', sub: 'home', path: '/protect' };
  }
  if (clean === '/protect/check-payment') {
    return { tab: 'protect', sub: 'check_payment', path: '/protect/check-payment' };
  }
  if (clean === '/activity') {
    return { tab: 'activity', transactionId: null, path: '/activity' };
  }
  if (clean.startsWith('/activity/')) {
    const id = decodeURIComponent(clean.slice('/activity/'.length));
    return {
      tab: 'activity',
      transactionId: id || null,
      path: id ? `/activity/${encodeURIComponent(id)}` : '/activity',
    };
  }
  if (clean === '/safety') {
    return { tab: 'safety', sub: 'hub', path: '/safety' };
  }
  if (clean === '/safety/shieldsense') {
    return { tab: 'safety', sub: 'shieldsense', path: '/safety/shieldsense' };
  }
  if (clean === '/safety/message-checker') {
    return { tab: 'safety', sub: 'message_checker', path: '/safety/message-checker' };
  }
  if (clean === '/safety/qr-checker') {
    return { tab: 'safety', sub: 'qr_checker', path: '/safety/qr-checker' };
  }
  if (clean === '/safety/emergency') {
    return { tab: 'safety', sub: 'emergency', path: '/safety/emergency' };
  }
  if (clean === '/safety/guides') {
    return { tab: 'safety', sub: 'guides', path: '/safety/guides' };
  }
  if (clean === '/settings') {
    return { tab: 'settings', sub: 'overview', path: '/settings' };
  }
  if (clean === '/settings/privacy') {
    return { tab: 'settings', sub: 'privacy', path: '/settings/privacy' };
  }
  if (clean === '/settings/permissions') {
    return { tab: 'settings', sub: 'permissions', path: '/settings/permissions' };
  }

  return { tab: 'protect', sub: 'home', path: '/protect' };
}

export function getTabDefaultPath(tab: NavTab): string {
  switch (tab) {
    case 'protect':
      return '/protect';
    case 'activity':
      return '/activity';
    case 'safety':
      return '/safety';
    case 'settings':
      return '/settings';
  }
}

export function useAppRouter() {
  const [route, setRoute] = useState<ParsedRoute>(() => {
    if (typeof window === 'undefined') {
      return { tab: 'protect', sub: 'home', path: '/protect' };
    }
    const parsed = parsePathname(window.location.pathname);
    if (window.location.pathname === '/' || window.location.pathname === '') {
      window.history.replaceState(null, '', parsed.path);
    }
    return parsed;
  });

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((targetPath: string, replace = false) => {
    const parsed = parsePathname(targetPath);
    if (typeof window !== 'undefined') {
      if (replace) {
        window.history.replaceState(null, '', parsed.path);
      } else if (window.location.pathname !== parsed.path) {
        window.history.pushState(null, '', parsed.path);
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
    setRoute(parsed);
  }, []);

  const goBack = useCallback(
    (fallbackPath: string) => {
      if (typeof window !== 'undefined' && window.history.length > 1) {
        window.history.back();
        return;
      }
      navigate(fallbackPath);
    },
    [navigate]
  );

  return { route, navigate, goBack };
}
