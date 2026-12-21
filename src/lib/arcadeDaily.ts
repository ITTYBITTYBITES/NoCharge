import { DAILY_EVENT, DAILY_GAMES, DAILY_KEY, readDaily, validDay } from './arcadeDailyShared';

export {
  DAILY_EVENT,
  DAILY_GAMES,
  DAILY_KEY,
  dateKey,
  readDaily,
  requestedDay,
  spotlightIndex,
  validDay,
} from './arcadeDailyShared';

export function completeDaily(slug: string, day: string, storage?: Pick<Storage, 'getItem' | 'setItem'>): boolean {
  if (!DAILY_GAMES.some(game => game.slug === slug) || !validDay(day)) return false;
  try {
    const target = storage ?? window.localStorage;
    const completed = [...new Set([...readDaily(target), `${slug}:${day}`])].sort((a,b) => a.slice(-10) < b.slice(-10) ? -1 : a.slice(-10) > b.slice(-10) ? 1 : 0).slice(-800);
    target.setItem(DAILY_KEY, JSON.stringify({ version: 1, completed }));
    if (!storage && typeof window !== 'undefined') {
      void import('./arcadeDailyProgressionBridge')
        .then(progress => progress.recordDailyCompletion(slug, day))
        .catch(() => { /* Daily play never depends on optional meta-progress. */ });
    }
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(DAILY_EVENT));
    return true;
  } catch { return false; }
}
