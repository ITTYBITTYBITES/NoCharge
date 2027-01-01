import {
  DEFAULT_MASTERY,
  PROGRESS_ALIAS_RECORDS,
  PROGRESS_GAMES,
  progressGame,
  type ProgressGame,
} from './arcadeProgressRegistry';
import { dateKey, validDay, readDaily } from './arcadeDailyShared';
import type { ArcadeDailyReport } from './arcadeDailyShared';
export type { ArcadeDailyReport } from './arcadeDailyShared';
export const PROGRESS_KEY = 'nocharge-arcade-progression-v1';
export const PROGRESS_EVENT = 'nocharge:arcade-progress';
export const UNLOCK_EVENT = 'nocharge:arcade-unlock';
export type Ranges = [number, number][];
export interface Counts {
  starts: Ranges;
  sessions: Ranges;
  wins: Ranges;
}
export interface Best {
  score?: number;
  milliseconds?: number;
}
export interface ArcadeProgress {
  version: 1;
  firstSeen: string;
  lastSeen: string;
  /** Interval sets of monotonically allocated session numbers, per writer/game.
   * Union is idempotent even for out-of-order completions and repeated imports. */
  actors: Record<string, Record<string, Counts>>;
  tiers: Record<string, number>;
  badges: number[];
  daily: string[];
  bests: Record<string, Best>;
  /** Optional mode/difficulty PBs; older schema-1 backups omit this field. */
  scopedBests?: Record<string, Best>;
  recent: Record<string, number>;
  activityDays: string[];
  pinned: number[];
}
export function emptyProgress(day = dateKey()): ArcadeProgress {
  return {
    version: 1,
    firstSeen: day,
    lastSeen: day,
    actors: {},
    tiers: {},
    badges: [],
    daily: [],
    bests: {},
    recent: {},
    activityDays: [],
    pinned: [],
  };
}
const union = <T extends string | number>(
  a: readonly T[],
  b: readonly T[],
): T[] =>
  [...new Set([...a, ...b])].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const int = (v: unknown, max = Number.MAX_SAFE_INTEGER): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max;
export function unionRanges(a: Ranges, b: Ranges): Ranges {
  const out: Ranges = [];
  for (const [lo, hi] of [...a, ...b].sort((a, b) => a[0] - b[0])) {
    const last = out.at(-1);
    if (last && lo <= last[1] + 1) last[1] = Math.max(last[1], hi);
    else out.push([lo, hi]);
  }
  return out;
}
export const rangeCount = (ranges: Ranges) =>
  ranges.reduce((n, [a, b]) => n + b - a + 1, 0);
const blankCounts = (): Counts => ({ starts: [], sessions: [], wins: [] });
export function gameCounts(
  state: ArcadeProgress,
  id: number,
): { starts: number; sessions: number; wins: number } {
  return Object.values(state.actors).reduce(
    (total, games) => {
      const c = games[id] ?? blankCounts();
      return {
        starts: total.starts + rangeCount(c.starts),
        sessions: total.sessions + rangeCount(c.sessions),
        wins: total.wins + rangeCount(c.wins),
      };
    },
    { starts: 0, sessions: 0, wins: 0 },
  );
}
export function stats(state: ArcadeProgress) {
  const ids = new Set(
    Object.values(state.actors)
      .flatMap((games) => Object.keys(games))
      .map(Number),
  );
  const counts = [...ids].map((id) => gameCounts(state, id));
  return {
    played: counts.filter((c) => c.starts > 0).length,
    sessions: counts.reduce((n, c) => n + c.sessions, 0),
    wins: counts.reduce((n, c) => n + c.wins, 0),
    daily: state.daily.length,
    dailyDays: new Set(state.daily.map((key) => key.slice(-10))).size,
    badges: state.badges.length,
    tiers: Object.values(state.tiers).reduce((n, t) => n + t, 0),
  };
}
export interface BadgeRule {
  id: number;
  title: string;
  criteria: string;
  group: 'breadth' | 'daily' | 'longevity' | 'seasonal';
  test: (state: ArcadeProgress, games: readonly ProgressGame[]) => boolean;
}
/** Stable IDs: existing daily bits 40–46 retain their original meanings.
 * New milestones occupy unused bits below the existing highest badge (123). */
export const DAILY_MILESTONES = [
  [1, 40],
  [3, 47],
  [7, 41],
  [14, 48],
  [30, 42],
  [60, 49],
  [100, 43],
  [180, 55],
  [365, 44],
  [500, 56],
  [730, 45],
  [1000, 46],
] as const;
/** Local calendar strings only; Feb 29 anniversaries begin Feb 28 in non-leap years.
 * Mar 1 and later returns qualify too; in leap years the boundary stays Feb 29. */
export function anniversaryDate(firstSeen: string, years: number): string {
  const year = String(Number(firstSeen.slice(0, 4)) + years).padStart(4, '0');
  const candidate = `${year}${firstSeen.slice(4)}`;
  return firstSeen.endsWith('-02-29') && !validDay(candidate)
    ? `${year}-02-28`
    : candidate;
}
export const BADGE_RULES: readonly BadgeRule[] = [
  {
    id: 0,
    title: 'First Victory',
    criteria: 'Record a win outcome in an Arcade game.',
    group: 'breadth',
    test: (s) => stats(s).wins >= 1,
  },
  ...[5, 10, 25, 50, 100, 200].map((n, i): BadgeRule => ({
    id: 1 + i,
    title: `Arcade Explorer ${n}`,
    criteria: `Start ${n} distinct Arcade games.`,
    group: 'breadth',
    test: (s) => stats(s).played >= n,
  })),
  ...[2, 4, 6].map((n, i): BadgeRule => ({
    id: 20 + i,
    title: `Across Genres ${n}`,
    criteria: `Start games from ${n} mechanic families.`,
    group: 'breadth',
    test: (s, games) =>
      new Set(
        games
          .filter((g) => gameCounts(s, g.id).starts > 0)
          .map((g) => g.family),
      ).size >= n,
  })),
  ...[1, 5, 10, 25, 50, 100, 200].map((n, i): BadgeRule => ({
    id: 30 + i,
    title: `Mastery Collector ${n}`,
    criteria: `Earn Bronze or higher in ${n} games.`,
    group: 'breadth',
    test: (s) => Object.values(s.tiers).filter((t) => t > 0).length >= n,
  })),
  ...DAILY_MILESTONES.map(([n, id]): BadgeRule => ({
    id,
    title: `Daily Challenger ${n}`,
    criteria: `Complete daily puzzles on ${n} distinct dates; missed days never reset progress.`,
    group: 'daily',
    test: (s) => stats(s).dailyDays >= n,
  })),
  ...[1, 2, 3, 5, 10].map((n, i): BadgeRule => ({
    id: 50 + i,
    title: `${n}-Year Regular`,
    criteria: `Return to Arcade on or after your ${n}-year local anniversary.`,
    group: 'longevity',
    test: (s) =>
      s.activityDays.some((day) => day >= anniversaryDate(s.firstSeen, n)),
  })),
  ...[
    {
      name: 'New Year',
      match: (d: string) =>
        d.slice(5, 7) === '01' &&
        Number(d.slice(8)) >= 1 &&
        Number(d.slice(8)) <= 7,
    },
    { name: 'March', match: (d: string) => d.slice(5, 7) === '03' },
    { name: 'June', match: (d: string) => d.slice(5, 7) === '06' },
    { name: 'September', match: (d: string) => d.slice(5, 7) === '09' },
    { name: 'December', match: (d: string) => d.slice(5, 7) === '12' },
  ].map((rule, i): BadgeRule => ({
    id: 60 + i,
    title: `${rule.name} Stamp`,
    criteria:
      rule.name === 'New Year'
        ? 'Play January 1–7, according to this device’s date.'
        : `Play in ${rule.name}, according to this device’s date.`,
    group: 'seasonal',
    test: (s) => s.activityDays.some(rule.match),
  })),
  {
    id: 70,
    title: 'Pass & Play Host',
    criteria: 'Start two different shared-device Arcade games.',
    group: 'breadth',
    test: (s, games) =>
      games.filter((g) => g.shared && gameCounts(s, g.id).starts > 0).length >=
      2,
  },
  ...['logic', 'memory', 'word', 'cards', 'strategy', 'quick', 'creative'].map(
    (family, i): BadgeRule => ({
      id: 100 + i,
      title: `${family[0].toUpperCase() + family.slice(1)} Regular`,
      criteria: `Finish 20 sessions in the ${family} mechanic family.`,
      group: 'breadth',
      test: (s, games) =>
        games
          .filter((g) => g.family === family)
          .reduce((n, g) => n + gameCounts(s, g.id).sessions, 0) >= 20,
    }),
  ),
  ...[2, 3, 4, 5].map((tier, i): BadgeRule => ({
    id: 120 + i,
    title: `${DEFAULT_MASTERY.labels[tier - 1]} Collection`,
    criteria: `Reach ${DEFAULT_MASTERY.labels[tier - 1]} in 5 games.`,
    group: 'breadth',
    test: (s) => Object.values(s.tiers).filter((t) => t >= tier).length >= 5,
  })),
  ...[10, 100, 1000].map((n, i): BadgeRule => ({
    id: 80 + i,
    title: `${n} Victories`,
    criteria: `Record ${n} win outcomes on this device. Shared-device wins are not attributed to a person.`,
    group: 'breadth',
    test: (s) => stats(s).wins >= n,
  })),
];
export function evaluateProgress(
  input: ArcadeProgress,
  games: readonly ProgressGame[] = PROGRESS_GAMES,
): ArcadeProgress {
  const state = structuredClone(input);
  // PR 3 alias migration (idempotent): fold each retired alias slug's tier,
  // bests, scoped bests, recent stamp, and daily dates into its canonical
  // record. Actor session ranges are intentionally NOT merged — sequence
  // numbers are allocated per game ID, so unioning alias+canonical ranges
  // would collapse distinct sessions. Historical alias counts stay under the
  // alias ID (stats() totals still include them); nothing is dropped.
  for (const { aliasId, canonicalId } of PROGRESS_ALIAS_RECORDS) {
    state.tiers[canonicalId] = Math.max(state.tiers[canonicalId] ?? 0, state.tiers[aliasId] ?? 0);
    const mergeBest = (target: Best, source: Best): Best => ({
      ...(target.score !== undefined || source.score !== undefined
        ? { score: Math.max(target.score ?? 0, source.score ?? 0) }
        : {}),
      ...(target.milliseconds !== undefined || source.milliseconds !== undefined
        ? { milliseconds: Math.min(target.milliseconds ?? Infinity, source.milliseconds ?? Infinity) }
        : {}),
    });
    const aliasBest = state.bests[aliasId];
    if (aliasBest) state.bests[canonicalId] = mergeBest(state.bests[canonicalId] ?? {}, aliasBest);
    if (state.scopedBests) {
      for (const [key, best] of Object.entries(state.scopedBests)) {
        if (!key.startsWith(`${aliasId}:`)) continue;
        const canonicalKey = `${canonicalId}:${key.slice(String(aliasId).length + 1)}`;
        state.scopedBests[canonicalKey] = mergeBest(state.scopedBests[canonicalKey] ?? {}, best);
      }
    }
    if (state.recent[aliasId] !== undefined) {
      state.recent[canonicalId] = Math.max(state.recent[canonicalId] ?? 0, state.recent[aliasId]);
    }
    if (state.daily.some((entry) => entry.startsWith(`${aliasId}:`))) {
      state.daily = union(
        state.daily.filter((entry) => !entry.startsWith(`${aliasId}:`)),
        state.daily
          .filter((entry) => entry.startsWith(`${aliasId}:`))
          .map((entry) => `${canonicalId}:${entry.slice(String(aliasId).length + 1)}`),
      );
    }
    // The folded tier now lives only on the canonical record. Deleting the
    // alias tier key keeps evaluated state canonical-keyed, which the QR/
    // backup transport relies on: unpacking re-creates zero tier slots for
    // retired IDs, and merge idempotency requires evaluateProgress to drop
    // them again. Historical alias bests/recent stamps stay as inert history.
    delete state.tiers[aliasId];
  }
  for (const game of games) {
    const rule = game.mastery ?? DEFAULT_MASTERY;
    const counts = gameCounts(state, game.id);
    const value = counts[rule.metric];
    let skillTier = 0;
    if (counts.sessions > 0)
      for (const benchmark of rule.skill ?? []) {
        // Missing scope is legacy/default only; never pool unrelated variants.
        const best =
          benchmark.mode || benchmark.difficulty
            ? state.scopedBests?.[
                `${game.id}:${benchmark.mode ?? 'default'}:${benchmark.difficulty ?? 'default'}`
              ]
            : state.bests[game.id];
        const metric = best?.[benchmark.metric];
        if (metric === undefined || !Number.isFinite(metric) || metric < 0)
          continue;
        if (
          benchmark.metric === 'milliseconds' &&
          (counts.wins === 0 || metric <= 0)
        )
          continue;
        const reached = benchmark.thresholds.filter((threshold) =>
          benchmark.metric === 'score'
            ? metric >= threshold
            : metric <= threshold,
        ).length;
        if (reached > 0)
          skillTier = Math.max(
            skillTier,
            Math.min(5, rule.thresholds.length, reached + 1),
          );
      }
    state.tiers[game.id] = Math.max(
      state.tiers[game.id] ?? 0,
      rule.thresholds.filter((n) => value >= n).length,
      skillTier,
    );
  }
  // Fixed point: future badge rules may refer to other milestones, never award XP incrementally.
  state.badges = union(
    state.badges,
    BADGE_RULES.filter((rule) => rule.test(state, games)).map(
      (rule) => rule.id,
    ),
  );
  return state;
}
export function xp(state: ArcadeProgress): number {
  const totals = stats(state);
  return (
    totals.sessions * 10 +
    totals.wins * 5 +
    totals.daily * 25 +
    totals.tiers * 100 +
    totals.badges * 50
  );
}
const rankNames = [
  'Newcomer',
  'Explorer',
  'Pathfinder',
  'Strategist',
  'Artisan',
  'Guardian',
  'Luminary',
  'Sage',
  'Legend',
  'Constellation',
];
/** Cumulative thresholds for levels 1–100. Linear per-rank cost ramps avoid
 * exponential cliffs. Every threshold is at or below the legacy quadratic curve. */
export const RANK_XP: readonly number[] = (() => {
  const floors = [0];
  for (let rank = 2; rank <= 100; rank++) {
    const cost =
      rank === 2
        ? 100
        : rank <= 15
          ? 150
          : rank <= 50
            ? 200 + 40 * (rank - 16)
            : 1600 + 60 * (rank - 51);
    floors.push(floors[floors.length - 1] + cost);
  }
  return Object.freeze(floors);
})();
export function arcadeRank(points: number) {
  let level = 1;
  while (level < 100 && points >= RANK_XP[level]) level++;
  const floor = RANK_XP[level - 1];
  const next = level === 100 ? floor : RANK_XP[level];
  return {
    level,
    title: `${rankNames[Math.min(9, Math.floor((level - 1) / 10))]} ${((level - 1) % 10) + 1}`,
    floor,
    next,
    progress:
      level === 100
        ? 1
        : Math.max(0, Math.min(1, (points - floor) / (next - floor))),
  };
}
/** Pure join, independent of URL, QR, files, storage or network. Future RTCDataChannel
 * peers (Trystero/Worker signaling) can exchange snapshots, call this same join,
 * and persist on both ends. Signaling would be an optional future network service,
 * not a dependency of the current zero-server manual transports. Never import a
 * sender's writer identity: session numbers are namespaced by the local writer. */
export function mergeArcadeProgress(
  local: ArcadeProgress,
  incoming: ArcadeProgress,
): ArcadeProgress {
  const out = emptyProgress(
    local.firstSeen < incoming.firstSeen ? local.firstSeen : incoming.firstSeen,
  );
  out.lastSeen =
    local.lastSeen > incoming.lastSeen ? local.lastSeen : incoming.lastSeen;
  for (const state of [local, incoming]) {
    for (const [actor, games] of Object.entries(state.actors)) {
      const target = (out.actors[actor] ??= {});
      for (const [id, value] of Object.entries(games)) {
        const old = target[id] ?? blankCounts();
        target[id] = {
          starts: unionRanges(old.starts, value.starts),
          sessions: unionRanges(old.sessions, value.sessions),
          wins: unionRanges(old.wins, value.wins),
        };
      }
    }
    for (const [id, tier] of Object.entries(state.tiers))
      out.tiers[id] = Math.max(out.tiers[id] ?? 0, tier);
    for (const [id, best] of Object.entries(state.bests)) {
      const old = (out.bests[id] ??= {});
      if (best.score !== undefined)
        old.score = Math.max(old.score ?? -Infinity, best.score);
      if (best.milliseconds !== undefined)
        old.milliseconds = Math.min(
          old.milliseconds ?? Infinity,
          best.milliseconds,
        );
    }
    for (const [key, best] of Object.entries(state.scopedBests ?? {})) {
      const old = ((out.scopedBests ??= {})[key] ??= {});
      if (best.score !== undefined)
        old.score = Math.max(old.score ?? -Infinity, best.score);
      if (best.milliseconds !== undefined)
        old.milliseconds = Math.min(
          old.milliseconds ?? Infinity,
          best.milliseconds,
        );
    }
    for (const [id, at] of Object.entries(state.recent))
      out.recent[id] = Math.max(out.recent[id] ?? 0, at);
  }
  out.badges = union(local.badges, incoming.badges);
  out.daily = union(local.daily, incoming.daily);
  out.activityDays = union(local.activityDays, incoming.activityDays);
  // Pinning is a local display preference, not a cross-device achievement.
  out.pinned = local.pinned.filter((id) => out.badges.includes(id));
  return evaluateProgress(out);
}
/** Reject malformed or oversized backups rather than partially overwriting local progress. */
export function validateProgress(value: unknown): ArcadeProgress {
  if (!value || typeof value !== 'object')
    throw Error('Not a progress backup.');
  const s = structuredClone(value) as ArcadeProgress;
  if (s.version !== 1) throw Error('Unsupported backup schema version.');
  if (
    !validDay(s.firstSeen) ||
    !validDay(s.lastSeen) ||
    s.firstSeen > s.lastSeen
  )
    throw Error('Invalid activity dates.');
  const object = (v: unknown) =>
    !!v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.getPrototypeOf(v) === Object.prototype;
  const id = (key: string) => /^\d{1,5}$/.test(key) && Number(key) <= 65535;
  const ranges = (v: unknown): v is Ranges =>
    Array.isArray(v) &&
    v.length <= 100000 &&
    v.every(
      (r) =>
        Array.isArray(r) &&
        r.length === 2 &&
        int(r[0]) &&
        r[0] > 0 &&
        int(r[1]) &&
        r[1] >= r[0],
    );
  for (const v of [s.actors, s.tiers, s.bests, s.recent])
    if (!object(v)) throw Error('Invalid progress records.');
  if (Object.keys(s.actors).length > 20000)
    throw Error('Too many activity writers.');
  for (const [actor, games] of Object.entries(s.actors)) {
    if (!/^[a-f0-9-]{16,64}$/.test(actor) || !object(games))
      throw Error('Invalid activity writer.');
    for (const [key, c] of Object.entries(games)) {
      if (
        !id(key) ||
        !object(c) ||
        !ranges(c.starts) ||
        !ranges(c.sessions) ||
        !ranges(c.wins)
      )
        throw Error('Invalid session intervals.');
      c.starts = unionRanges([], c.starts);
      c.sessions = unionRanges([], c.sessions);
      c.wins = unionRanges([], c.wins);
      if (
        JSON.stringify(unionRanges(c.starts, c.sessions)) !==
          JSON.stringify(c.starts) ||
        JSON.stringify(unionRanges(c.sessions, c.wins)) !==
          JSON.stringify(c.sessions)
      )
        throw Error('Wins must belong to completed sessions and starts.');
    }
  }
  for (const [key, tier] of Object.entries(s.tiers))
    if (!id(key) || !int(tier, 5)) throw Error('Invalid mastery tier.');
  for (const [key, best] of Object.entries(s.bests))
    if (
      !id(key) ||
      !object(best) ||
      Object.entries(best).some(
        ([k, v]) =>
          !['score', 'milliseconds'].includes(k) ||
          typeof v !== 'number' ||
          !Number.isFinite(v) ||
          v < 0 ||
          v > 1e15,
      )
    )
      throw Error('Invalid personal best.');
  if (s.scopedBests !== undefined) {
    if (!object(s.scopedBests)) throw Error('Invalid scoped personal bests.');
    for (const [key, best] of Object.entries(s.scopedBests)) {
      const [game, mode, difficulty, ...rest] = key.split(':');
      if (
        !id(game) ||
        rest.length ||
        !validScope(mode) ||
        !validScope(difficulty)
      )
        throw Error('Invalid personal-best scope.');
      validateProgress({
        ...emptyProgress(s.firstSeen),
        bests: { [game]: best },
      });
    }
  }
  for (const [key, at] of Object.entries(s.recent))
    if (!id(key) || !int(at, 8640000000000000))
      throw Error('Invalid recent activity.');
  if (
    !Array.isArray(s.badges) ||
    !s.badges.every((n) => int(n, 65535)) ||
    !Array.isArray(s.pinned) ||
    !s.pinned.every((n) => int(n, 65535)) ||
    s.pinned.length > 12
  )
    throw Error('Invalid badge data.');
  if (
    !Array.isArray(s.activityDays) ||
    !s.activityDays.every(validDay) ||
    !Array.isArray(s.daily) ||
    !s.daily.every(
      (d) =>
        typeof d === 'string' &&
        /^\d{1,5}:/.test(d) &&
        id(d.split(':')[0]) &&
        validDay(d.slice(d.indexOf(':') + 1)),
    )
  )
    throw Error('Invalid daily data.');
  s.badges = union([], s.badges);
  s.daily = union([], s.daily);
  s.activityDays = union([], s.activityDays);
  return structuredClone({
    version: s.version,
    firstSeen: s.firstSeen,
    lastSeen: s.lastSeen,
    actors: s.actors,
    tiers: s.tiers,
    badges: s.badges,
    daily: s.daily,
    bests: s.bests,
    ...(s.scopedBests ? { scopedBests: s.scopedBests } : {}),
    recent: s.recent,
    activityDays: s.activityDays,
    pinned: s.pinned,
  });
}
export function readProgress(): ArcadeProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw && raw.length > 2_000_000) throw Error('Backup too large');
    const state = raw ? validateProgress(JSON.parse(raw)) : emptyProgress();
    for (const key of readDaily()) {
      const slug = key.slice(0, -11);
      const game = progressGame(slug);
      if (game)
        state.daily = union(state.daily, [`${game.id}:${key.slice(-10)}`]);
    }
    return raw || state.daily.length ? evaluateProgress(state) : state;
  } catch {
    return emptyProgress();
  }
}
export function saveProgress(state: ArcadeProgress): boolean {
  try {
    const existing = localStorage.getItem(PROGRESS_KEY);
    if (existing) {
      if (existing.length > 2_000_000) throw Error('Backup too large');
      validateProgress(JSON.parse(existing));
    }
    const previous = readProgress();
    const next = mergeArcadeProgress(validateProgress(state), previous);
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    const notices = BADGE_RULES.filter(
      (b) => next.badges.includes(b.id) && !previous.badges.includes(b.id),
    ).map((b) => b.title);
    for (const game of PROGRESS_GAMES)
      if ((next.tiers[game.id] ?? 0) > (previous.tiers[game.id] ?? 0))
        notices.push(
          `${game.slug}: ${game.mastery.labels[next.tiers[game.id] - 1]}`,
        );
    if (arcadeRank(xp(next)).level > arcadeRank(xp(previous)).level)
      notices.push(`Rank: ${arcadeRank(xp(next)).title}`);
    window.dispatchEvent(new Event(PROGRESS_EVENT));
    if (notices.length)
      window.dispatchEvent(new CustomEvent(UNLOCK_EVENT, { detail: notices }));
    return true;
  } catch {
    if (typeof window !== 'undefined')
      window.dispatchEvent(
        new CustomEvent(PROGRESS_EVENT, {
          detail:
            'Progress could not be saved. Browser storage may be unavailable or full.',
        }),
      );
    return false;
  }
}
let writer: string | undefined;
const sequences = new Map<number, number>();
export interface ArcadeSessionToken {
  actor: string;
  gameId: number;
  sequence: number;
}
export function beginArcadeSession(slug: string): ArcadeSessionToken | null {
  const game = progressGame(slug);
  if (!game || typeof window === 'undefined') return null;
  try {
    writer ??= crypto.randomUUID();
  } catch {
    return null;
  }
  const sequence = (sequences.get(game.id) ?? 0) + 1;
  sequences.set(game.id, sequence);
  const token = { actor: writer, gameId: game.id, sequence };
  recordArcadeSession(token, { startedOnly: true });
  return token;
}
export type ArcadeOutcome = 'win' | 'complete' | 'loss';
export interface ArcadeSessionResult {
  startedOnly?: boolean;
  /** Legacy spelling retained for existing callers. Prefer outcome. */
  win?: boolean;
  outcome?: ArcadeOutcome;
  score?: number;
  durationMs?: number;
  milliseconds?: number;
  day?: string;
  mode?: string;
  difficulty?: string;
  daily?: { date: string; challengeId?: string };
}
export interface ArcadeOutcomeReport extends ArcadeSessionResult {
  gameId: string | number;
  /** Reuse the token for duplicate exit callbacks; allocate a new one on a new run. */
  session: ArcadeSessionToken | null;
  outcome: ArcadeOutcome;
}
const validScope = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-zA-Z0-9_. -]{1,64}$/.test(value);
const reportingGame = (id: unknown) =>
  typeof id === 'string'
    ? progressGame(id)
    : PROGRESS_GAMES.find((g) => g.id === id);
export function recordArcadeSession(report: ArcadeOutcomeReport): boolean;
export function recordArcadeSession(
  token: ArcadeSessionToken,
  result?: ArcadeSessionResult,
): boolean;
/** Never throw through a game action, even with malformed JS input or blocked storage. */
export function recordArcadeSession(
  input: ArcadeSessionToken | ArcadeOutcomeReport,
  result: ArcadeSessionResult = {},
): boolean {
  try {
    if (
      !input ||
      typeof input !== 'object' ||
      !result ||
      typeof result !== 'object'
    )
      return false;
    let token: ArcadeSessionToken;
    if ('session' in input) {
      const game = reportingGame(input.gameId);
      if (!game || !input.session || input.session.gameId !== game.id)
        return false;
      token = input.session;
      result = input;
    } else token = input;
    if (
      result.outcome !== undefined &&
      !['win', 'complete', 'loss'].includes(result.outcome)
    )
      return false;
    if (
      (result.mode !== undefined && !validScope(result.mode)) ||
      (result.difficulty !== undefined && !validScope(result.difficulty))
    )
      return false;
    const duration = result.durationMs ?? result.milliseconds;
    if (
      result.score !== undefined &&
      (typeof result.score !== 'number' ||
        !Number.isFinite(result.score) ||
        result.score < 0 ||
        result.score > 1e15)
    )
      return false;
    if (
      duration !== undefined &&
      (typeof duration !== 'number' ||
        !Number.isFinite(duration) ||
        duration <= 0 ||
        duration > 1e15)
    )
      return false;
    if (
      result.daily &&
      (!validDay(result.daily.date) ||
        !validChallenge(result.daily.challengeId))
    )
      return false;
    if (result.daily && (result.outcome === 'loss' || result.startedOnly))
      return false;
    return recordSession(token, {
      ...result,
      milliseconds: result.outcome === 'loss' ? undefined : duration,
      win: result.outcome ? result.outcome === 'win' : result.win,
    });
  } catch {
    return false;
  }
}
function recordSession(
  token: ArcadeSessionToken,
  result: ArcadeSessionResult,
): boolean {
  if (
    !PROGRESS_GAMES.some((g) => g.id === token.gameId) ||
    !/^[a-f0-9-]{16,64}$/.test(token.actor) ||
    !int(token.sequence) ||
    token.sequence < 1
  )
    return false;
  const state = readProgress();
  const day = result.day ?? dateKey();
  if (!validDay(day)) return false;
  const games = (state.actors[token.actor] ??= {});
  const c = (games[token.gameId] ??= blankCounts());
  c.starts = unionRanges(c.starts, [[token.sequence, token.sequence]]);
  if (!result.startedOnly)
    c.sessions = unionRanges(c.sessions, [[token.sequence, token.sequence]]);
  if (!result.startedOnly && result.win)
    c.wins = unionRanges(c.wins, [[token.sequence, token.sequence]]);
  const best =
    result.mode || result.difficulty
      ? ((state.scopedBests ??= {})[
          `${token.gameId}:${result.mode ?? 'default'}:${result.difficulty ?? 'default'}`
        ] ??= {})
      : (state.bests[token.gameId] ??= {});
  if (
    result.score !== undefined &&
    Number.isFinite(result.score) &&
    result.score >= 0
  )
    best.score = Math.max(best.score ?? 0, result.score);
  if (
    result.milliseconds !== undefined &&
    Number.isFinite(result.milliseconds) &&
    result.milliseconds > 0
  )
    best.milliseconds = Math.min(
      best.milliseconds ?? Infinity,
      result.milliseconds,
    );
  state.activityDays = union(state.activityDays, [day]);
  state.firstSeen = state.firstSeen < day ? state.firstSeen : day;
  state.lastSeen = state.lastSeen > day ? state.lastSeen : day;
  state.recent[token.gameId] = Date.now();
  if (result.daily)
    state.daily = union(state.daily, [`${token.gameId}:${result.daily.date}`]);
  const saved = saveProgress(state);
  if (saved && result.daily) projectDaily(token.gameId, result.daily.date);
  return saved;
}
const validChallenge = (value: unknown) =>
  value === undefined ||
  (typeof value === 'string' && /^[a-zA-Z0-9_.-]{1,80}$/.test(value));
/** The date is the stable daily identity: replay/challenge aliases never award twice. */
export function recordDailyCompletion(report: ArcadeDailyReport): boolean;
export function recordDailyCompletion(slug: string, day: string): boolean;
export function recordDailyCompletion(
  input: string | ArcadeDailyReport,
  day?: string,
): boolean {
  try {
    const game = reportingGame(
      typeof input === 'string' ? input : input?.gameId,
    );
    const date = typeof input === 'string' ? day : input?.date;
    if (
      !game ||
      !validDay(date ?? null) ||
      (typeof input === 'object' && !validChallenge(input.challengeId))
    )
      return false;
    const state = readProgress();
    state.daily = union(state.daily, [`${game.id}:${date}`]);
    const saved = saveProgress(state);
    if (saved) projectDaily(game.id, date!);
    return saved;
  } catch {
    return false;
  }
}
function projectDaily(gameId: number, day: string) {
  const game = PROGRESS_GAMES.find((g) => g.id === gameId);
  if (!game || !['word-loom', 'nonogram'].includes(game.slug)) return;
  try {
    const completed = union(readDaily(localStorage), [`${game.slug}:${day}`])
      .sort((a, b) =>
        a.slice(-10) < b.slice(-10) ? -1 : a.slice(-10) > b.slice(-10) ? 1 : 0,
      )
      .slice(-800);
    localStorage.setItem(
      'nocharge-arcade-daily-v1',
      JSON.stringify({ version: 1, completed }),
    );
    window.dispatchEvent(new Event('nocharge:daily-change'));
  } catch {
    /* Optional legacy projection never breaks gameplay. */
  }
}
