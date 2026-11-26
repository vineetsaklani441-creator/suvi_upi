import {
  DEFAULT_PERSONAL_PROFILE,
  SEED_ACTIVITY_RECORDS,
  SEED_CAPTURED_TRANSACTIONS,
} from '../data/seedActivity';
import {
  ActivityRecord,
  CapturedTransaction,
  PersonalSafetyProfile,
  UserSettings,
} from '../types/upi';

const ACTIVITY_STORAGE_KEY = 'upi_shield_activity_v3';
const TRANSACTIONS_STORAGE_KEY = 'upi_shield_transactions_v3';
const PROFILE_STORAGE_KEY = 'upi_shield_profile_v3';
const SETTINGS_STORAGE_KEY = 'upi_shield_settings_v3';

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  showNumericScore: true,
  showDemoShortcuts: true,
  compactActivityView: false,
  safetyReminders: true,
  notificationTrackingEnabled: true,
  retentionDays: 90,
  language: 'English (India)',
};

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<UserSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPersonalProfile(): PersonalSafetyProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(DEFAULT_PERSONAL_PROFILE)
      );
      return DEFAULT_PERSONAL_PROFILE;
    }
    return {
      ...DEFAULT_PERSONAL_PROFILE,
      ...(JSON.parse(raw) as Partial<PersonalSafetyProfile>),
    };
  } catch {
    return DEFAULT_PERSONAL_PROFILE;
  }
}

export function savePersonalProfile(profile: PersonalSafetyProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export function loadActivityRecords(): ActivityRecord[] {
  try {
    const raw = localStorage.getItem(ACTIVITY_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        ACTIVITY_STORAGE_KEY,
        JSON.stringify(SEED_ACTIVITY_RECORDS)
      );
      return SEED_ACTIVITY_RECORDS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ActivityRecord[]) : SEED_ACTIVITY_RECORDS;
  } catch {
    return SEED_ACTIVITY_RECORDS;
  }
}

export function saveActivityRecords(records: ActivityRecord[]): void {
  try {
    localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage errors
  }
}

export function loadCapturedTransactions(retentionDays = 90): CapturedTransaction[] {
  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    let list: CapturedTransaction[];
    if (!raw) {
      list = SEED_CAPTURED_TRANSACTIONS;
      localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(list));
    } else {
      const parsed = JSON.parse(raw);
      list = Array.isArray(parsed)
        ? (parsed as CapturedTransaction[])
        : SEED_CAPTURED_TRANSACTIONS;
    }

    if (retentionDays > 0) {
      const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
      return list.filter((tx) => new Date(tx.timestamp).getTime() >= cutoff);
    }
    return list;
  } catch {
    return SEED_CAPTURED_TRANSACTIONS;
  }
}

export function saveCapturedTransactions(txns: CapturedTransaction[]): void {
  try {
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(txns));
  } catch {
    // Ignore storage errors
  }
}

export function resetToDemoData(): {
  records: ActivityRecord[];
  transactions: CapturedTransaction[];
  profile: PersonalSafetyProfile;
} {
  saveActivityRecords(SEED_ACTIVITY_RECORDS);
  saveCapturedTransactions(SEED_CAPTURED_TRANSACTIONS);
  savePersonalProfile(DEFAULT_PERSONAL_PROFILE);
  return {
    records: SEED_ACTIVITY_RECORDS,
    transactions: SEED_CAPTURED_TRANSACTIONS,
    profile: DEFAULT_PERSONAL_PROFILE,
  };
}

export function clearAllLocalData(): void {
  try {
    localStorage.removeItem(ACTIVITY_STORAGE_KEY);
    localStorage.removeItem(TRANSACTIONS_STORAGE_KEY);
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    localStorage.removeItem(SETTINGS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
