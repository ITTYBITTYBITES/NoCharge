/**
 * Studio persistence (docs/studio/contracts.md §5).
 *
 * Primary store: IndexedDB `nocharge-studio` v1, `saves` store holding
 * the per-(slug, rev) autosave plus labeled Colorway Forks. Fallback:
 * the single `localStorage` backup pointer
 * (`nc-studio:backup-pointer:v1`) carrying metadata + the compact
 * `#c=` payload for the most recent save. Eviction rules are locked:
 * at most 5 auto-managed records per (slug, rev) — 1 autosave + up to
 * 4 forks — with LRU eviction of unpinned records under pressure and
 * an `#s=` export offered before any cap eviction of a pinned fork.
 *
 * The pure planners and copy tiers in this module are unit-testable in
 * Node; every browser API is guarded so importing never throws.
 */

import { encodeCompactShareToken } from './codec';

export const MAX_RECORDS_PER_SHEET_REV = 5;

const DB_NAME = 'nocharge-studio';
const DB_VERSION = 1;
const SAVES_STORE = 'saves';
const BACKUP_POINTER_KEY = 'nc-studio:backup-pointer:v1';

export interface StudioSaveRecord {
  readonly key: string;
  readonly slug: string;
  readonly rev: number;
  readonly title: string;
  readonly updatedAt: number;
  /** null = the autosave (primary draft); a string labels a fork. */
  readonly label: string | null;
  readonly pinned: boolean;
  /** [regionId, colorIndex][] — filled regions only. */
  readonly fills: readonly (readonly [number, number])[];
  /** [colorIndex, 0xRRGGBB][] palette overrides. */
  readonly overrides: readonly (readonly [number, number])[];
}

export function saveKey(slug: string, rev: number, label: string | null): string {
  return `${slug}@${rev}@${label ?? 'autosave'}`;
}

function isRecordArray(value: unknown): value is readonly (readonly [number, number])[] {
  return (
    Array.isArray(value) &&
    value.every(
      (pair) =>
        Array.isArray(pair) &&
        pair.length === 2 &&
        Number.isInteger(pair[0]) &&
        Number.isInteger(pair[1]),
    )
  );
}

export function sanitizeSaveRecord(value: unknown): StudioSaveRecord | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Partial<StudioSaveRecord>;
  if (
    typeof record.slug !== 'string' ||
    !Number.isInteger(record.rev) ||
    typeof record.updatedAt !== 'number' ||
    !isRecordArray(record.fills) ||
    !isRecordArray(record.overrides)
  ) {
    return null;
  }
  const label = typeof record.label === 'string' && record.label ? record.label : null;
  return {
    key: saveKey(record.slug, record.rev as number, label),
    slug: record.slug,
    rev: record.rev as number,
    title: typeof record.title === 'string' ? record.title : record.slug,
    updatedAt: record.updatedAt,
    label,
    pinned: record.pinned === true,
    fills: record.fills,
    overrides: record.overrides,
  };
}

// ---------------------------------------------------------- pure planners

/**
 * Plan evictions needed before inserting a new fork so the sheet stays
 * within the 5-record cap. The autosave is never evicted by the cap.
 * Unpinned forks go first (LRU); if only pinned forks remain, the LRU
 * pinned fork is chosen and `requiresExportOffer` is true — the caller
 * must offer that fork's `#s=` link before evicting it (contracts §5.1).
 */
export function planForkEvictions(
  existing: readonly StudioSaveRecord[],
  slug: string,
  rev: number,
): { readonly evict: readonly StudioSaveRecord[]; readonly requiresExportOffer: boolean } {
  const forSheet = existing.filter((record) => record.slug === slug && record.rev === rev);
  const overflow = forSheet.length + 1 - MAX_RECORDS_PER_SHEET_REV;
  if (overflow <= 0) return { evict: [], requiresExportOffer: false };
  const forks = forSheet
    .filter((record) => record.label !== null)
    .sort((a, b) => a.updatedAt - b.updatedAt);
  const unpinned = forks.filter((record) => !record.pinned);
  const evict = unpinned.slice(0, overflow);
  if (evict.length >= overflow) return { evict, requiresExportOffer: false };
  const pinned = forks.filter((record) => record.pinned);
  return {
    evict: [...evict, ...pinned.slice(0, overflow - evict.length)],
    requiresExportOffer: true,
  };
}

/**
 * Cross-sheet LRU under storage pressure (contracts §5.1): evict down
 * to `keepCount` records, orphaned revisions first (rev no longer
 * current for its slug), then unpinned, least-recently-updated first.
 * Pinned forks are exempt unless every candidate is pinned.
 */
export function planPressureEvictions(
  existing: readonly StudioSaveRecord[],
  currentRevBySlug: Readonly<Record<string, number>>,
  keepCount: number,
): readonly StudioSaveRecord[] {
  const overflow = existing.length - keepCount;
  if (overflow <= 0) return [];
  const isOrphaned = (record: StudioSaveRecord): boolean => {
    const current = currentRevBySlug[record.slug];
    return current !== undefined && record.rev !== current;
  };
  const ranked = [...existing].sort((a, b) => {
    const orphanDelta = Number(isOrphaned(b)) - Number(isOrphaned(a));
    if (orphanDelta !== 0) return orphanDelta;
    const pinDelta = Number(a.pinned) - Number(b.pinned);
    if (pinDelta !== 0) return pinDelta;
    return a.updatedAt - b.updatedAt;
  });
  const unpinnedCount = ranked.filter((record) => !record.pinned).length;
  const pool = unpinnedCount >= overflow ? ranked.filter((r) => !r.pinned) : ranked;
  return pool.slice(0, overflow);
}

// ------------------------------------------------------- honest copy tier

export type PersistTier = 'persisted' | 'default' | 'pressure' | 'unavailable';

export interface PersistCopyInput {
  readonly available: boolean;
  readonly persisted: boolean | null;
  readonly usage?: number;
  readonly quota?: number;
}

/**
 * Copy tiers driven by real signals only (contracts §5.3). Never
 * claims permanence or sync: there is no account and no server copy.
 */
export function persistCopyMessage(input: PersistCopyInput): {
  readonly tier: PersistTier;
  readonly message: string;
} {
  if (!input.available) {
    return {
      tier: 'unavailable',
      message:
        "This save couldn't be stored on this device. Copy your share link or download a PDF to keep this sheet.",
    };
  }
  if (input.persisted === true) {
    return { tier: 'persisted', message: 'Saved on this device.' };
  }
  const underPressure =
    typeof input.usage === 'number' &&
    typeof input.quota === 'number' &&
    input.quota > 0 &&
    input.usage / input.quota > 0.8;
  if (underPressure) {
    return {
      tier: 'pressure',
      message:
        'Saved on this device, but storage is almost full — your browser may clear older saves. Download a PDF or copy the link to keep this sheet safe.',
    };
  }
  return {
    tier: 'default',
    message:
      'Saved on this device. Your browser may clear it if storage is low — download a PDF or copy the link to keep it safe.',
  };
}

// ------------------------------------------------------------- IndexedDB

function indexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openStudioDb(): Promise<IDBDatabase | null> {
  if (!indexedDbAvailable()) return Promise.resolve(null);
  return new Promise((resolve) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SAVES_STORE)) {
        const store = db.createObjectStore(SAVES_STORE, { keyPath: 'key' });
        store.createIndex('bySlugRev', ['slug', 'rev'], { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T | null> {
  return new Promise((resolve) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

export async function listStudioSaves(): Promise<StudioSaveRecord[]> {
  const db = await openStudioDb();
  if (!db) return [];
  try {
    const raw = await requestToPromise(
      db.transaction(SAVES_STORE, 'readonly').objectStore(SAVES_STORE).getAll(),
    );
    if (!Array.isArray(raw)) return [];
    return raw
      .map((value) => sanitizeSaveRecord(value))
      .filter((record): record is StudioSaveRecord => record !== null);
  } catch {
    return [];
  } finally {
    db.close();
  }
}

export async function getStudioSave(
  slug: string,
  rev: number,
  label: string | null,
): Promise<StudioSaveRecord | null> {
  const db = await openStudioDb();
  if (!db) return null;
  try {
    const raw = await requestToPromise(
      db
        .transaction(SAVES_STORE, 'readonly')
        .objectStore(SAVES_STORE)
        .get(saveKey(slug, rev, label)),
    );
    return sanitizeSaveRecord(raw);
  } catch {
    return null;
  } finally {
    db.close();
  }
}

export async function putStudioSave(record: StudioSaveRecord): Promise<boolean> {
  const db = await openStudioDb();
  if (!db) return false;
  try {
    const transaction = db.transaction(SAVES_STORE, 'readwrite');
    transaction.objectStore(SAVES_STORE).put(record);
    await new Promise<void>((resolve) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => resolve();
      transaction.onabort = () => resolve();
    });
    return transaction.error === null;
  } catch {
    return false;
  } finally {
    db.close();
  }
}

export async function deleteStudioSaves(keys: readonly string[]): Promise<void> {
  if (keys.length === 0) return;
  const db = await openStudioDb();
  if (!db) return;
  try {
    const transaction = db.transaction(SAVES_STORE, 'readwrite');
    const store = transaction.objectStore(SAVES_STORE);
    for (const key of keys) store.delete(key);
    await new Promise<void>((resolve) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => resolve();
      transaction.onabort = () => resolve();
    });
  } catch {
    // Eviction failures are non-fatal; the next save replans.
  } finally {
    db.close();
  }
}

// ------------------------------------------------------- backup pointer

export interface StudioBackupPointer {
  readonly slug: string;
  readonly rev: number;
  readonly title: string;
  readonly updatedAt: number;
  readonly payload: string;
}

/** Refresh the localStorage backup pointer after a successful write. */
export function writeBackupPointer(record: StudioSaveRecord): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const pointer: StudioBackupPointer = {
      slug: record.slug,
      rev: record.rev,
      title: record.title,
      updatedAt: record.updatedAt,
      payload: encodeCompactShareToken({
        rev: record.rev,
        fills: new Map(record.fills),
        overrides: new Map(record.overrides),
      }),
    };
    window.localStorage.setItem(BACKUP_POINTER_KEY, JSON.stringify(pointer));
    return true;
  } catch {
    return false;
  }
}

export function readBackupPointer(): StudioBackupPointer | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(BACKUP_POINTER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudioBackupPointer>;
    if (
      typeof parsed.slug !== 'string' ||
      !Number.isInteger(parsed.rev) ||
      typeof parsed.payload !== 'string'
    ) {
      return null;
    }
    return {
      slug: parsed.slug,
      rev: parsed.rev as number,
      title: typeof parsed.title === 'string' ? parsed.title : parsed.slug,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      payload: parsed.payload,
    };
  } catch {
    return null;
  }
}

// ------------------------------------------------------- autosave draft
//
// The working draft autosaves to `localStorage` on every edit (debounced
// by the workspace, flushed on pagehide/visibility-hidden) so a mobile
// browser killing the tab cannot lose unsaved fills. It is separate from
// the manual Save record above: Save still writes the IndexedDB autosave
// + backup pointer, and Clear flows through the same edit path, so the
// draft always mirrors the sheet on screen. On load the workspace
// restores in this order: explicit share link, then this draft, then
// the IndexedDB autosave.

export const STUDIO_DRAFT_KEY_PREFIX = 'nc-studio:draft:v1:';

export function studioDraftKey(slug: string): string {
  return `${STUDIO_DRAFT_KEY_PREFIX}${slug}`;
}

export interface StudioDraft {
  readonly slug: string;
  readonly rev: number;
  readonly updatedAt: number;
  /** [regionId, colorIndex][] — filled regions only. */
  readonly fills: readonly (readonly [number, number])[];
  /** [colorIndex, 0xRRGGBB][] palette overrides. */
  readonly overrides: readonly (readonly [number, number])[];
}

export function serializeStudioDraft(draft: StudioDraft): string {
  return JSON.stringify({
    slug: draft.slug,
    rev: draft.rev,
    updatedAt: draft.updatedAt,
    fills: draft.fills,
    overrides: draft.overrides,
  });
}

/**
 * Parses a stored draft for exactly this sheet + revision. Anything
 * malformed, or written for a different sheet/revision, is rejected so
 * a stale draft can never resurrect fills onto the wrong artwork.
 */
export function parseStudioDraft(raw: string | null, slug: string, rev: number): StudioDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StudioDraft>;
    if (parsed.slug !== slug || parsed.rev !== rev || !isRecordArray(parsed.fills) || !isRecordArray(parsed.overrides)) {
      return null;
    }
    return {
      slug,
      rev,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      fills: parsed.fills,
      overrides: parsed.overrides,
    };
  } catch {
    return null;
  }
}

export function writeStudioDraft(draft: StudioDraft, storage?: Storage | null): boolean {
  const target = storage ?? (typeof window === 'undefined' ? null : window.localStorage);
  if (!target) return false;
  try {
    target.setItem(studioDraftKey(draft.slug), serializeStudioDraft(draft));
    return true;
  } catch {
    return false;
  }
}

export function readStudioDraft(slug: string, rev: number, storage?: Storage | null): StudioDraft | null {
  const target = storage ?? (typeof window === 'undefined' ? null : window.localStorage);
  if (!target) return null;
  try {
    return parseStudioDraft(target.getItem(studioDraftKey(slug)), slug, rev);
  } catch {
    return null;
  }
}

// ------------------------------------------------- storage state (read-only)

/**
 * Read-only storage state for honest save copy. Studio never requests
 * a storage-persistence upgrade (polish pass: save/fork actions stay
 * completely silent — no permission prompts); `persisted()` here is
 * only a status read, and `estimate()` only gauges pressure.
 */
export async function readPersistState(): Promise<PersistCopyInput> {
  if (typeof navigator === 'undefined' || !navigator.storage) {
    return { available: false, persisted: null };
  }
  try {
    const persisted =
      typeof navigator.storage.persisted === 'function'
        ? await navigator.storage.persisted()
        : null;
    const estimate =
      typeof navigator.storage.estimate === 'function'
        ? await navigator.storage.estimate()
        : null;
    return {
      available: true,
      persisted,
      usage: estimate?.usage,
      quota: estimate?.quota,
    };
  } catch {
    return { available: true, persisted: null };
  }
}
