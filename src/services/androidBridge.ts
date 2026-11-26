import { CapturedTransaction } from '../types/upi';

export interface BridgeEnvironment {
  isCapacitorNative: boolean;
  platform: 'android' | 'web';
  notificationListenerAvailable: boolean;
  statusDescription: string;
}

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => string;
      Plugins?: {
        UpiNotificationBridge?: {
          checkPermission?: () => Promise<{ granted: boolean }>;
          openNotificationSettings?: () => Promise<void>;
          getBufferedNotifications?: () => Promise<{ items: string[] }>;
        };
      };
    };
  }
}

export function getBridgeEnvironment(): BridgeEnvironment {
  const cap = typeof window !== 'undefined' ? window.Capacitor : undefined;
  const isNative = Boolean(cap?.isNativePlatform?.());
  const platform = isNative && cap?.getPlatform?.() === 'android' ? 'android' : 'web';

  return {
    isCapacitorNative: isNative,
    platform,
    notificationListenerAvailable: Boolean(
      isNative && cap?.Plugins?.UpiNotificationBridge
    ),
    statusDescription: isNative
      ? 'Running inside Capacitor Android runtime with native notification bridge.'
      : 'Running in Web Browser mode. Live Android NotificationListenerService requires the native Capacitor Android wrapper; use Paste/Simulate Notification to test real parsing.',
  };
}

export type NativeCaptureCallback = (tx: CapturedTransaction) => void;
