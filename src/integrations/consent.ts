export type AnalyticsConsentStatus = 'accepted' | 'declined';

export interface AnalyticsConsentRecord {
  status: AnalyticsConsentStatus;
  updatedAt: number;
}

export interface ConsentStateSnapshot {
  accepted: boolean;
  showBanner: boolean;
  record: AnalyticsConsentRecord | null;
  requiresExplicitOptIn: boolean;
}

export interface RegionDetectionInput {
  timeZone?: string;
  languages?: readonly string[];
}

export const CONSENT_STORAGE_KEY = 'nocharge:consent';
export const CONSENT_DECLINE_TTL_MS = 180 * 24 * 60 * 60 * 1000;

const AMBIGUOUS_TIMEZONES = new Set([
  'UTC',
  'Etc/UTC',
  'Etc/UCT',
  'GMT',
  'Etc/GMT',
  'Etc/GMT+0',
  'Etc/GMT-0',
  'Etc/GMT0',
]);

const EEA_UK_CH_EXTRA_TIMEZONES = new Set([
  'Atlantic/Reykjavik',
  'Atlantic/Canary',
  'Atlantic/Madeira',
  'Atlantic/Azores',
  'Atlantic/Faroe',
  'Arctic/Longyearbyen',
]);

const EEA_UK_CH_REGIONS = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
  'DE', 'GR', 'HU', 'IS', 'IE', 'IT', 'LV', 'LI', 'LT', 'LU',
  'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  'GB', 'UK', 'CH', 'AX', 'GF', 'GP', 'MQ', 'RE', 'YT', 'MF',
  'PM', 'FO', 'GI', 'GG', 'JE', 'IM',
]);

function extractLocaleRegion(tag: string): string | null {
  const trimmed = tag.trim();
  if (!trimmed) return null;
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.Locale === 'function') {
      const region = new Intl.Locale(trimmed).region;
      if (region) return region.toUpperCase();
    }
  } catch {
    // Fall back to pattern matching for non-standard tags.
  }
  const match = trimmed.match(/(?:^|[-_])([A-Za-z]{2})(?:$|[-_])/u);
  return match ? match[1].toUpperCase() : null;
}

function resolveBrowserTimeZone(override?: string): string {
  if (typeof override === 'string') return override.trim();
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone?.trim() ?? '';
  } catch {
    return '';
  }
}

function resolveBrowserLanguages(override?: readonly string[]): readonly string[] {
  if (override) return override;
  if (typeof navigator === 'undefined') return [];
  if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
    return navigator.languages;
  }
  return navigator.language ? [navigator.language] : [];
}

/**
 * Returns true when strict opt-in consent is required:
 * - browser timezone starts with `Europe/` (or is an EEA/UK/CH territory timezone),
 * - timezone detection is unavailable or ambiguous (`''`, `'UTC'`, `'GMT'`), or
 * - the visitor's primary regional locale belongs to the EEA, UK, or Switzerland.
 */
export function requiresExplicitAnalyticsConsent(input?: RegionDetectionInput): boolean {
  const timeZone = resolveBrowserTimeZone(input?.timeZone);
  if (!timeZone || AMBIGUOUS_TIMEZONES.has(timeZone)) return true;
  if (timeZone.startsWith('Europe/') || EEA_UK_CH_EXTRA_TIMEZONES.has(timeZone)) return true;

  const languages = resolveBrowserLanguages(input?.languages);
  for (const tag of languages) {
    const region = extractLocaleRegion(tag);
    if (!region) continue;
    return EEA_UK_CH_REGIONS.has(region);
  }
  return false;
}

export function isDeclineExpired(updatedAt: number, now: number = Date.now()): boolean {
  return !Number.isFinite(updatedAt) || updatedAt <= 0 || now - updatedAt >= CONSENT_DECLINE_TTL_MS;
}

export function parseConsentRecord(raw: string | null): AnalyticsConsentRecord | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AnalyticsConsentRecord>;
    if (
      (parsed.status === 'accepted' || parsed.status === 'declined')
      && typeof parsed.updatedAt === 'number'
      && Number.isFinite(parsed.updatedAt)
      && parsed.updatedAt > 0
    ) {
      return { status: parsed.status, updatedAt: parsed.updatedAt };
    }
    return null;
  } catch {
    return null;
  }
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readStoredConsent(storage: StorageLike | null = defaultStorage()): AnalyticsConsentRecord | null {
  if (!storage) return null;
  try {
    return parseConsentRecord(storage.getItem(CONSENT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeStoredConsent(
  status: AnalyticsConsentStatus,
  now: number = Date.now(),
  storage: StorageLike | null = defaultStorage(),
): AnalyticsConsentRecord {
  const record: AnalyticsConsentRecord = { status, updatedAt: now };
  if (storage) {
    try {
      storage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Keep the decision in session memory when browser storage is blocked.
    }
  }
  return record;
}

export function resolveInitialConsentState(
  now: number = Date.now(),
  storage: StorageLike | null = defaultStorage(),
  regionInput?: RegionDetectionInput,
): ConsentStateSnapshot {
  const requiresExplicitOptIn = requiresExplicitAnalyticsConsent(regionInput);
  const stored = readStoredConsent(storage);

  if (stored?.status === 'accepted') {
    return {
      accepted: true,
      showBanner: false,
      record: stored,
      requiresExplicitOptIn,
    };
  }

  if (stored?.status === 'declined') {
    if (!isDeclineExpired(stored.updatedAt, now)) {
      return {
        accepted: false,
        showBanner: false,
        record: stored,
        requiresExplicitOptIn,
      };
    }
    return {
      accepted: false,
      showBanner: true,
      record: null,
      requiresExplicitOptIn,
    };
  }

  if (!requiresExplicitOptIn) {
    const autoAccepted = writeStoredConsent('accepted', now, storage);
    return {
      accepted: true,
      showBanner: false,
      record: autoAccepted,
      requiresExplicitOptIn: false,
    };
  }

  return {
    accepted: false,
    showBanner: true,
    record: null,
    requiresExplicitOptIn: true,
  };
}
