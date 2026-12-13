import { progressGame } from './arcadeProgressRegistry';
/** Daily completion metadata only. Never an individual game's saved board. */
export const DAILY_KEY = 'nocharge-arcade-daily-v1';
export const DAILY_EVENT = 'nocharge:daily-change';
export const DAILY_GAMES = [
  { slug: 'word-loom', title: 'Word Loom', clock: 'local' },
  { slug: 'nonogram', title: 'Nonogram', clock: 'UTC' },
] as const;
export function dateKey(date = new Date(), utc = false): string {
  return utc ? date.toISOString().slice(0, 10) : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function validDay(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
export function requestedDay(): string | null {
  if (typeof window === 'undefined') return null;
  const value = new URLSearchParams(window.location.search).get('daily');
  return validDay(value) ? value : null;
}
export function spotlightIndex(day: string): number {
  return Math.floor(Date.parse(`${day}T12:00:00Z`) / 86400000) % DAILY_GAMES.length;
}
export function readDaily(storage?: Pick<Storage, 'getItem'>): string[] {
  try {
    const raw = (storage ?? window.localStorage).getItem(DAILY_KEY);
    if (raw && raw.length > 60000) return [];
    const data = raw ? JSON.parse(raw) : { version: 1, completed: [] };
    if (data?.version !== 1 || !Array.isArray(data.completed)) return [];
    // Read-only projection lets imported daily metadata appear on the daily hub.
    // Do not import the progression engine here: it migrates legacy daily data.
    if (!storage) {
      const progressRaw = window.localStorage.getItem('nocharge-arcade-progression-v1');
      if (progressRaw && progressRaw.length <= 2_000_000) {
        try {
          const progress = JSON.parse(progressRaw);
          if (progress.version === 1 && Array.isArray(progress.daily)) for (const game of DAILY_GAMES) {
            const id = progressGame(game.slug)?.id;
            for (const key of progress.daily) if (typeof key === 'string' && key.startsWith(`${id}:`) && validDay(key.slice(key.indexOf(':')+1))) data.completed.push(`${game.slug}:${key.slice(-10)}`);
          }
        } catch { /* An unreadable optional backup must not prevent daily play. */ }
      }
    }
    return [...new Set<string>(data.completed.filter((key: unknown): key is string => typeof key === 'string' && DAILY_GAMES.some(game => key.startsWith(`${game.slug}:`) && validDay(key.slice(game.slug.length + 1)))))].sort().slice(-800);
  } catch { return []; }
}
export function completeDaily(slug: string, day: string, storage?: Pick<Storage, 'getItem' | 'setItem'>): boolean {
  if (!DAILY_GAMES.some(game => game.slug === slug) || !validDay(day)) return false;
  try {
    const target = storage ?? window.localStorage;
    const completed = [...new Set([...readDaily(target), `${slug}:${day}`])].sort((a,b) => a.slice(-10) < b.slice(-10) ? -1 : a.slice(-10) > b.slice(-10) ? 1 : 0).slice(-800);
    target.setItem(DAILY_KEY, JSON.stringify({ version: 1, completed }));
    if (!storage && typeof window !== 'undefined') void import('./arcadeProgression').then(progress => progress.recordDailyCompletion(slug, day)).catch(() => { /* Daily play never depends on optional meta-progress. */ });
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(DAILY_EVENT));
    return true;
  } catch { return false; }
}
