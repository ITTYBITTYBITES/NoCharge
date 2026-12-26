/**
 * Continue-strip probe (docs/studio/contracts.md §5).
 *
 * Reads only save *metadata* — slug/title/updatedAt — never fills, so the
 * hub can decide strip visibility without loading any artwork state.
 * Primary signal is the IndexedDB save store; the localStorage backup
 * pointer is the fallback when IndexedDB is unavailable. Every failure
 * resolves to `null` (strip stays hidden); this probe never writes,
 * never creates a database just to look for one, and never logs.
 */

export interface StudioContinueTarget {
  readonly slug: string;
  readonly title?: string;
  readonly updatedAt?: number;
}

const DB_NAME = 'nocharge-studio';
const SAVES_STORE = 'saves';
const BACKUP_POINTER_KEY = 'nc-studio:backup-pointer:v1';
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

interface SaveIndexRecord {
  slug?: unknown;
  title?: unknown;
  updatedAt?: unknown;
}

function readBackupPointer(): StudioContinueTarget | null {
  try {
    const raw = window.localStorage.getItem(BACKUP_POINTER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveIndexRecord;
    if (typeof parsed.slug !== 'string' || !SLUG_PATTERN.test(parsed.slug)) return null;
    return {
      slug: parsed.slug,
      ...(typeof parsed.title === 'string' ? { title: parsed.title } : {}),
      ...(typeof parsed.updatedAt === 'number' ? { updatedAt: parsed.updatedAt } : {}),
    };
  } catch {
    return null;
  }
}

function newestSave(records: unknown[]): StudioContinueTarget | null {
  let newest: StudioContinueTarget | null = null;
  for (const record of records) {
    if (!record || typeof record !== 'object') continue;
    const candidate = record as SaveIndexRecord;
    if (typeof candidate.slug !== 'string' || !SLUG_PATTERN.test(candidate.slug)) continue;
    const updatedAt = typeof candidate.updatedAt === 'number' ? candidate.updatedAt : 0;
    if (!newest || updatedAt >= (newest.updatedAt ?? 0)) {
      newest = {
        slug: candidate.slug,
        ...(typeof candidate.title === 'string' ? { title: candidate.title } : {}),
        updatedAt,
      };
    }
  }
  return newest;
}

async function probeIndexedDb(): Promise<StudioContinueTarget | null> {
  if (typeof indexedDB === 'undefined') return null;
  // Avoid creating an empty database merely to discover there are no saves.
  if (typeof indexedDB.databases === 'function') {
    const databases = await indexedDB.databases().catch(() => null);
    if (databases && !databases.some((database) => database.name === DB_NAME)) return null;
  }
  return new Promise((resolve) => {
    const request = indexedDB.open(DB_NAME);
    request.onupgradeneeded = () => {
      // A just-created database has no saves yet; delete it again below.
    };
    request.onerror = () => resolve(null);
    request.onsuccess = () => {
      const db = request.result;
      const createdEmpty = !db.objectStoreNames.contains(SAVES_STORE);
      if (createdEmpty) {
        const name = db.name;
        db.close();
        indexedDB.deleteDatabase(name).onsuccess = () => resolve(null);
        indexedDB.deleteDatabase(name).onerror = () => resolve(null);
        return;
      }
      try {
        const getAll = db.transaction(SAVES_STORE, 'readonly').objectStore(SAVES_STORE).getAll();
        getAll.onsuccess = () => {
          db.close();
          resolve(newestSave(Array.isArray(getAll.result) ? getAll.result : []));
        };
        getAll.onerror = () => {
          db.close();
          resolve(null);
        };
      } catch {
        db.close();
        resolve(null);
      }
    };
  });
}

export async function probeContinueTarget(): Promise<StudioContinueTarget | null> {
  if (typeof window === 'undefined') return null;
  try {
    return (await probeIndexedDb()) ?? readBackupPointer();
  } catch {
    return readBackupPointer();
  }
}
