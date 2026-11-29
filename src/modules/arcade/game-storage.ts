/** Storage is optional, may be blocked, and must never break play. */
export const ARCADE_RECORDS_KEY = 'nocharge:arcade-slice-v1';
export interface SliceRecords { best: number; highest: number; completed: string[] }
const empty = (): SliceRecords => ({ best: 0, highest: 0, completed: [] });
export function readSliceRecords(storage: Pick<Storage, 'getItem'>): SliceRecords {
  try {
    const data: unknown = JSON.parse(storage.getItem(ARCADE_RECORDS_KEY) ?? 'null');
    if (!data || typeof data !== 'object') return empty();
    const value = data as Partial<SliceRecords>;
    const number = (input: unknown) => typeof input === 'number' && Number.isSafeInteger(input) && input >= 0 ? input : 0;
    return { best: number(value.best), highest: number(value.highest), completed: Array.isArray(value.completed) ? value.completed.filter((id): id is string => typeof id === 'string').slice(0, 200) : [] };
  } catch { return empty(); }
}
export function updateSliceRecords(storage: Pick<Storage, 'getItem' | 'setItem'>, update: Partial<SliceRecords>): SliceRecords {
  const current = readSliceRecords(storage);
  const next = { best: Math.max(current.best, update.best ?? 0), highest: Math.max(current.highest, update.highest ?? 0), completed: [...new Set([...current.completed, ...(update.completed ?? [])])] };
  try { storage.setItem(ARCADE_RECORDS_KEY, JSON.stringify(next)); } catch { /* Continue with in-memory records. */ }
  return next;
}
