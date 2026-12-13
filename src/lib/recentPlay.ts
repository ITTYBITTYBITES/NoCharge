/** Local return links only: never game state, timestamps, analytics or network data. */
export const RECENT_PLAY_KEY = 'nocharge-recent-play-v1';
export const EXPERIENCE_RECENT_KEY = 'nocharge-experience-history-v1';
export type HistorySection = 'arcade' | 'experiences';
const historyKey = (section: HistorySection) => section === 'arcade' ? RECENT_PLAY_KEY : EXPERIENCE_RECENT_KEY;
export const RECENT_PLAY_EVENT = 'nocharge:recent-play-change';
export const RECENT_PLAY_LIMIT = 6;
const ID = /^(?:arcade|experience)-[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export interface RecentPlayStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function browserStorage(): RecentPlayStorage | undefined {
  try { return typeof window === 'undefined' ? undefined : window.localStorage; } catch { return undefined; }
}

export function readRecentPlay(storage = browserStorage(), section: HistorySection = 'arcade'): string[] {
  try {
    const raw = storage?.getItem(historyKey(section)) ?? (section === 'experiences' ? storage?.getItem(RECENT_PLAY_KEY) : null);
    if (!raw || raw.length > 4096) return [];
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || !('version' in data) || data.version !== 1 || !('ids' in data) || !Array.isArray(data.ids)) return [];
    return [...new Set(data.ids.filter((id): id is string => typeof id === 'string' && id.length <= 120 && ID.test(id) && id.startsWith(section === 'arcade' ? 'arcade-' : 'experience-')))].slice(0, RECENT_PLAY_LIMIT);
  } catch { return []; }
}

function notify(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(RECENT_PLAY_EVENT));
}

export function recordRecentPlay(id: string, storage = browserStorage()): boolean {
  if (!storage || id.length > 120 || !ID.test(id)) return false;
  try {
    const section = id.startsWith('arcade-') ? 'arcade' : 'experiences';
    if (section === 'arcade' && storage.getItem(EXPERIENCE_RECENT_KEY) === null) {
      storage.setItem(EXPERIENCE_RECENT_KEY, JSON.stringify({ version: 1, ids: readRecentPlay(storage, 'experiences') }));
    }
    const previousIds = readRecentPlay(storage, section);
    if (previousIds[0] === id) return true;
    const ids = [id, ...previousIds.filter((previous) => previous !== id)].slice(0, RECENT_PLAY_LIMIT);
    storage.setItem(historyKey(section), JSON.stringify({ version: 1, ids }));
    notify();
    return true;
  } catch { return false; }
}

export function clearRecentPlay(storage = browserStorage(), section: HistorySection = 'arcade'): boolean {
  if (!storage) return false;
  try {
    if (section === 'arcade' && storage.getItem(EXPERIENCE_RECENT_KEY) === null) storage.setItem(EXPERIENCE_RECENT_KEY, JSON.stringify({ version: 1, ids: readRecentPlay(storage, 'experiences') }));
    storage.setItem(historyKey(section), JSON.stringify({ version: 1, ids: [] })); notify(); return true; } catch { return false; }
}
